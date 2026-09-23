import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { WsException } from "@nestjs/websockets";
import { JwtValidationService } from "../jwt/jwt-validation.service";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { canUserLogin, isAccountVerified } from "@/common";

@Injectable()
export class WsJwtGuard implements CanActivate {
  private readonly logger = new StructuredLogger(WsJwtGuard.name);

  constructor(
    private readonly jwtValidation: JwtValidationService,
    private readonly userRepo: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const client = context.switchToWs().getClient();
      const token =
        client.handshake?.auth?.token ||
        client.handshake?.headers?.authorization?.replace("Bearer ", "");

      if (!token) {
        throw new WsException("No token provided");
      }

      const payload = await this.jwtValidation.validateToken(token);
      const userId = typeof payload.sub === "string" ? payload.sub : undefined;

      if (!userId) {
        throw new WsException("Invalid token: no user ID");
      }

      const user = await this.userRepo.findByIdDomain(userId);
      if (!user || !canUserLogin(user.status)) {
        throw new WsException("Unauthorized");
      }
      if (!isAccountVerified(user)) {
        throw new WsException("Email verification required");
      }

      // Attach user to socket data namespace
      client.data = { ...client.data, userId };

      return true;
    } catch (error) {
      this.logger.error(
        "WebSocket auth failed",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
      );
      throw new WsException("Unauthorized");
    }
  }
}
