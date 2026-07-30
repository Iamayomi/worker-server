import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRole } from "@/common";

@Injectable()
export class ChatPolicy {
  private readonly logger = new StructuredLogger(ChatPolicy.name);

  async canCreateConversation(): Promise<boolean> {
    return true;
  }

  async canViewConversation(isParticipant: boolean): Promise<boolean> {
    try {
      if (!isParticipant) {
        this.logger.warn("View conversation denied: not a participant");
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error("Chat policy canViewConversation failed", error);
      return false;
    }
  }

  async canSendMessage(isParticipant: boolean): Promise<boolean> {
    try {
      if (!isParticipant) {
        this.logger.warn("Send message denied: not a participant");
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error("Chat policy canSendMessage failed", error);
      return false;
    }
  }

  async canMarkAsRead(isParticipant: boolean): Promise<boolean> {
    try {
      if (!isParticipant) {
        this.logger.warn("Mark as read denied: not a participant");
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error("Chat policy canMarkAsRead failed", error);
      return false;
    }
  }

  async canViewParticipants(isParticipant: boolean, roles: UserRole[]): Promise<boolean> {
    try {
      if (isParticipant) return true;
      const allowed = roles.some(role =>
        [UserRole.SUPER_ADMIN, UserRole.SUPPORT, UserRole.MODERATOR].includes(role),
      );
      if (!allowed) {
        this.logger.warn("View participants denied: not a participant or admin");
      }
      return allowed;
    } catch (error) {
      this.logger.error("Chat policy canViewParticipants failed", error);
      return false;
    }
  }
}
