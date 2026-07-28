import {
  UseFilters,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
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
import { WsRateLimitGuard } from "@/infrastructure/auth/guards/ws-rate-limit.guard";
import { JwtValidationService } from "@/infrastructure/auth/jwt/jwt-validation.service";
import { OnlineUserService } from "@/infrastructure/cache/online-user.service";
import { GetParticipantsUseCase } from "@/domain/chat/use-cases";
import { SendMessageUseCase, MarkAsReadUseCase } from "@/domain/chat/use-cases";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { SendMessageDto, TypingDto, ReadDto } from "./dto/chat.dto";

const MAX_ONLINE_STATUS_USERIDS = 100;

@UseFilters(new WsExceptionFilter())
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGINS?.split(",") || ["http://localhost:3000"],
    credentials: true,
  },
  namespace: "/chat",
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new StructuredLogger(ChatGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly sendMessageUseCase: SendMessageUseCase,
    private readonly markAsReadUseCase: MarkAsReadUseCase,
    private readonly getParticipantsUseCase: GetParticipantsUseCase,
    private readonly onlineUserService: OnlineUserService,
    private readonly jwtValidation: JwtValidationService,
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

      const payload = await this.jwtValidation.validateToken(token);
      const userId = typeof payload.sub === "string" ? payload.sub : undefined;

      if (!userId) {
        this.logger.warn("Connection rejected: Invalid token payload");
        client.disconnect();
        return;
      }

      client.data.userId = userId;
      await this.onlineUserService.addOnlineUser(userId, client.id);

      try {
        this.server.emit("user:online", { userId });
      } catch (emitError) {
        // Clean up Redis if emit fails
        await this.onlineUserService.removeOnlineUser(userId, client.id);
        throw emitError;
      }
    } catch (error) {
      this.logger.error(
        "Connection error",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
      );
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    try {
      const userId = client.data?.userId;
      if (userId) {
        await this.onlineUserService.removeOnlineUser(userId, client.id);
        const isStillOnline = await this.onlineUserService.isUserOnline(userId);
        if (!isStillOnline) {
          this.server.emit("user:offline", { userId });
        }
      }
    } catch (error) {
      this.logger.error(
        "Disconnect error",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
      );
    }
  }

  @UseGuards(WsJwtGuard, WsRateLimitGuard)
  @SubscribeMessage("chat:send")
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: SendMessageDto,
  ) {
    try {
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

      const message = result.data?.message;
      if (!message) {
        return {
          event: "error",
          data: { message: "Failed to create message" },
        };
      }

      const participantResult = await this.getParticipantsUseCase.execute({
        conversationId: data.conversationId,
        userId: senderId,
      });

      const otherUserId = participantResult.data?.otherUserId;

      client.emit("chat:message", { ...message, isOwn: true });

      if (otherUserId) {
        this.emitToUser(otherUserId, "chat:message", {
          ...message,
          isOwn: false,
        });
      }

      return { event: "chat:sent", data: { messageId: message.id } };
    } catch (error) {
      this.logger.error(
        "handleSendMessage error",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
      );
      return { event: "error", data: { message: "Failed to send message" } };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:typing")
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: TypingDto,
  ) {
    try {
      const userId = client.data.userId;
      if (!userId) return;
      const participantResult = await this.getParticipantsUseCase.execute({
        conversationId: data.conversationId,
        userId,
      });

      const otherUserId = participantResult.data?.otherUserId;

      if (otherUserId) {
        this.emitToUser(otherUserId, "chat:typing", {
          conversationId: data.conversationId,
          userId,
        });
      }
    } catch (error) {
      this.logger.error(
        "handleTyping error",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
      );
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:stop_typing")
  async handleStopTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: TypingDto,
  ) {
    try {
      const userId = client.data.userId;
      if (!userId) return;
      const participantResult = await this.getParticipantsUseCase.execute({
        conversationId: data.conversationId,
        userId,
      });

      const otherUserId = participantResult.data?.otherUserId;

      if (otherUserId) {
        this.emitToUser(otherUserId, "chat:stop_typing", {
          conversationId: data.conversationId,
          userId,
        });
      }
    } catch (error) {
      this.logger.error(
        "handleStopTyping error",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
      );
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:read")
  async handleRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: ReadDto,
  ) {
    try {
      const userId = client.data.userId;
      if (!userId) {
        return { event: "error", data: { message: "Unauthorized" } };
      }

      const result = await this.markAsReadUseCase.execute({
        conversationId: data.conversationId,
        userId,
      });

      const count = result.data?.count || 0;
      const participantResult = await this.getParticipantsUseCase.execute({
        conversationId: data.conversationId,
        userId,
      });
      const otherUserId = participantResult.data?.otherUserId;

      if (otherUserId) {
        this.emitToUser(otherUserId, "chat:read_receipt", {
          conversationId: data.conversationId,
          readBy: userId,
          count,
        });
      }

      return { event: "chat:read_confirmed", data: { count } };
    } catch (error) {
      this.logger.error(
        "handleRead error",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
      );
      return { event: "error", data: { message: "Failed to mark as read" } };
    }
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:heartbeat")
  async handleHeartbeat(@ConnectedSocket() client: Socket) {
    const userId = client.data?.userId;
    if (userId) {
      await this.onlineUserService.refreshTtl(userId);
    }
    return { event: "chat:heartbeat_ack" };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage("chat:online_status")
  async handleOnlineStatus(
    @ConnectedSocket() _client: Socket,
    @MessageBody() data: { userIds: string[] },
  ) {
    if (
      !Array.isArray(data.userIds) ||
      data.userIds.length > MAX_ONLINE_STATUS_USERIDS
    ) {
      return {
        event: "error",
        data: { message: "userIds must be an array with max 100 entries" },
      };
    }

    const status = await this.onlineUserService.getOnlineUsers(data.userIds);
    return {
      event: "chat:online_status",
      data: Array.from(status.entries()).map(([userId, online]) => ({
        userId,
        online,
      })),
    };
  }

  private emitToUser(userId: string, event: string, data: unknown): void {
    this.onlineUserService
      .getUserSockets(userId)
      .then(socketIds => {
        socketIds.forEach(socketId => {
          this.server.to(socketId).emit(event, data);
        });
      })
      .catch(error => {
        this.logger.error(
          "Failed to emit to user",
          error instanceof Error
            ? error
            : new Error(
                typeof error === "string"
                  ? error
                  : (JSON.stringify(error) ?? "Unknown error"),
              ),
          { userId, event },
        );
      });
  }
}
