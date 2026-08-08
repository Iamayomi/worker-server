import { Injectable } from "@nestjs/common";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { JwtValidationService } from "@/infrastructure/auth/jwt/jwt-validation.service";
import { ConversationParticipantRepository } from "@/infrastructure/database/chat/conversation-participant.repository";
import { OnlineUserService } from "@/infrastructure/cache/online-user.service";
import { StructuredLogger } from "@/common/logging/structured-logger";

interface JoinLeavePayload {
  conversationId?: string;
}

interface TypingPayload extends JoinLeavePayload {
  isTyping?: boolean;
}

@Injectable()
@WebSocketGateway({
  namespace: "/chat",
  cors: { origin: true, credentials: true },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new StructuredLogger(ChatGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtValidation: JwtValidationService,
    private readonly participantRepo: ConversationParticipantRepository,
    private readonly onlineUserService: OnlineUserService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const authToken = client.handshake?.auth?.token;
      const authHeader = client.handshake?.headers?.authorization;
      const token =
        typeof authToken === "string" && authToken.length > 0
          ? authToken
          : authHeader?.replace(/^Bearer\s+/i, "");

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtValidation.validateToken(token);
      const userId = payload.sub;

      if (!userId) {
        client.disconnect();
        return;
      }

      client.data = { ...client.data, userId };

      const conversationIds =
        await this.participantRepo.listConversationIdsForUser(userId);
      client.data = { ...client.data, conversationIds };

      void client.join(this.userRoom(userId));
      for (const conversationId of conversationIds) {
        void client.join(this.room(conversationId));
      }

      await this.onlineUserService.addOnlineUser(userId, client.id);

      for (const conversationId of conversationIds) {
        this.server.to(this.room(conversationId)).emit("presence.online", {
          userId,
        });
      }
      this.server.to(this.userRoom(userId)).emit("presence.online", { userId });

      this.logger.info("Chat client connected", { user_id: userId });
    } catch (error) {
      this.logger.error("Chat connection failed", error);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const userId = client.data?.userId as string | undefined;
    const conversationIds = (client.data?.conversationIds ??
      []) as string[];

    if (userId) {
      await this.onlineUserService.removeOnlineUser(userId, client.id);
      const stillOnline = await this.onlineUserService.isUserOnline(userId);
      if (!stillOnline) {
        for (const conversationId of conversationIds) {
          this.server.to(this.room(conversationId)).emit("presence.offline", {
            userId,
          });
        }
        this.server.to(this.userRoom(userId)).emit("presence.offline", {
          userId,
        });
      }
    }

    this.logger.info("Chat client disconnected", { user_id: userId });
  }

  @SubscribeMessage("join")
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: JoinLeavePayload,
  ): Promise<void> {
    const userId = client.data?.userId as string | undefined;
    const conversationId = payload?.conversationId;
    if (!userId || !conversationId) {
      throw new WsException("Invalid payload");
    }

    const membership = await this.participantRepo.findByConversationAndUser(
      conversationId,
      userId,
    );
    if (!membership) {
      throw new WsException("Not a participant of this conversation");
    }

    void client.join(this.room(conversationId));
  }

  @SubscribeMessage("leave")
  handleLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: JoinLeavePayload,
  ): void {
    const conversationId = payload?.conversationId;
    if (!conversationId) return;
    void client.leave(this.room(conversationId));
  }

  @SubscribeMessage("typing")
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: TypingPayload,
  ): Promise<void> {
    const userId = client.data?.userId as string | undefined;
    const conversationId = payload?.conversationId;
    if (!userId || !conversationId) {
      throw new WsException("Invalid payload");
    }

    const membership = await this.participantRepo.findByConversationAndUser(
      conversationId,
      userId,
    );
    if (!membership) {
      throw new WsException("Not a participant of this conversation");
    }

    client.to(this.room(conversationId)).emit("chat.typing", {
      conversationId,
      userId,
      isTyping: payload.isTyping ?? false,
    });
  }

  emitToConversation(
    conversationId: string,
    event: string,
    data: Record<string, any>,
  ): void {
    this.server.to(this.room(conversationId)).emit(event, data);
  }

  emitToUser(userId: string, event: string, data: Record<string, any>): void {
    this.server.to(this.userRoom(userId)).emit(event, data);
  }

  private room(conversationId: string): string {
    return `conversation:${conversationId}`;
  }

  private userRoom(userId: string): string {
    return `user:${userId}`;
  }
}
