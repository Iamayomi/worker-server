import { UseFilters, UseGuards } from "@nestjs/common";
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { WsExceptionFilter } from "@/common/filters";
import { WsJwtGuard } from "@/infrastructure/auth/guards/ws-jwt.guard";
import { OnlineUserService } from "@/infrastructure/cache/online-user.service";
import { GetParticipantsUseCase } from "@/domain/chat/use-cases";
import { SendMessageUseCase, MarkAsReadUseCase } from "@/domain/chat/use-cases";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { SendMessageDto, TypingDto, ReadDto } from "./dto/chat.dto";

@UseFilters(new WsExceptionFilter())
@WebSocketGateway({
  cors: { origin: "*", credentials: true },
  namespace: "/chat",
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new StructuredLogger(ChatGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly sendMessageUseCase: SendMessageUseCase,
    private readonly markAsReadUseCase: MarkAsReadUseCase,
    private readonly getParticipantsUseCase: GetParticipantsUseCase,
    private readonly onlineUserService: OnlineUserService,
  ) {}

  afterInit(): void {
    this.logger.info("Chat Gateway initialized");
  }

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token =
        client.handshake?.auth?.token ||
        client.handshake?.headers?.authorization?.replace("Bearer ", "");

      if (!token) {
        this.logger.warn("Connection rejected: No token");
        client.disconnect();
        return;
      }

      // Token validation happens in @UseGuards, but for handleConnection
      // we need to manually validate since guards don't run here
      const userId = client.handshake?.auth?.userId;
      if (!userId) {
        client.disconnect();
        return;
      }

      client.data.userId = userId;
      await this.onlineUserService.addOnlineUser(userId, client.id);
      this.server.emit("user:online", { userId });
    } catch (error) {
      this.logger.error("Connection error", error instanceof Error ? error : new Error(String(error)));
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const userId = client.data?.userId;
    if (userId) {
      await this.onlineUserService.removeOnlineUser(userId, client.id);
      const isStillOnline = await this.onlineUserService.isUserOnline(userId);
      if (!isStillOnline) {
        this.server.emit("user:offline", { userId });
      }
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:send")
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: SendMessageDto,
  ) {
    const senderId = client.data.userId;
    if (!senderId) {
      return { event: "error", data: { message: "Unauthorized" } };
    }

    const result = await this.sendMessageUseCase.execute({
      conversationId: data.conversationId,
      senderId,
      content: data.content,
    });

    if (result.error) {
      return { event: "error", data: result };
    }

    const message = (result.data as any)?.message;
    const participantResult = await this.getParticipantsUseCase.execute(
      data.conversationId,
      senderId,
    );

    const otherUserId = (participantResult.data as any)?.otherUserId;

    client.emit("chat:message", { ...message, isOwn: true });

    if (otherUserId) {
      this.emitToUser(otherUserId, "chat:message", { ...message, isOwn: false });
    }

    return { event: "chat:sent", data: { messageId: message?.id } };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:typing")
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: TypingDto,
  ) {
    const userId = client.data.userId;
    if (!userId) return;

    const participantResult = await this.getParticipantsUseCase.execute(
      data.conversationId,
      userId,
    );
    const otherUserId = (participantResult.data as any)?.otherUserId;

    if (otherUserId) {
      this.emitToUser(otherUserId, "chat:typing", {
        conversationId: data.conversationId,
        userId,
      });
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:stop_typing")
  async handleStopTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: TypingDto,
  ) {
    const userId = client.data.userId;
    if (!userId) return;

    const participantResult = await this.getParticipantsUseCase.execute(
      data.conversationId,
      userId,
    );
    const otherUserId = (participantResult.data as any)?.otherUserId;

    if (otherUserId) {
      this.emitToUser(otherUserId, "chat:stop_typing", {
        conversationId: data.conversationId,
        userId,
      });
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:read")
  async handleRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: ReadDto,
  ) {
    const userId = client.data.userId;
    if (!userId) {
      return { event: "error", data: { message: "Unauthorized" } };
    }

    const result = await this.markAsReadUseCase.execute({
      conversationId: data.conversationId,
      userId,
    });

    const count = (result.data as any)?.count || 0;
    const participantResult = await this.getParticipantsUseCase.execute(
      data.conversationId,
      userId,
    );
    const otherUserId = (participantResult.data as any)?.otherUserId;

    if (otherUserId) {
      this.emitToUser(otherUserId, "chat:read_receipt", {
        conversationId: data.conversationId,
        readBy: userId,
        count,
      });
    }

    return { event: "chat:read_confirmed", data: { count } };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:online_status")
  async handleOnlineStatus(
    @ConnectedSocket() _client: Socket,
    @MessageBody() data: { userIds: string[] },
  ) {
    const status = await this.onlineUserService.getOnlineUsers(data.userIds);
    return {
      event: "chat:online_status",
      data: Array.from(status.entries()).map(([userId, online]) => ({ userId, online })),
    };
  }

  private emitToUser(userId: string, event: string, data: unknown): void {
    this.onlineUserService.getUserSockets(userId).then(socketIds => {
      socketIds.forEach(socketId => {
        this.server.to(socketId).emit(event, data);
      });
    });
  }
}
