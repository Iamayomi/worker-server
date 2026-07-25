import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { JwtValidationService } from "@/infrastructure/auth/jwt/jwt-validation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { RedisCacheService } from "@/infrastructure/cache/redis-cache.service";
import { ResponseBuilder } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";

@Injectable()
export class RefreshTokenUseCase {
  private readonly logger = new StructuredLogger(RefreshTokenUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    private readonly jwtService: JwtGenerationService,
    private readonly jwtValidation: JwtValidationService,
    private readonly sessionService: SessionService,
    private readonly redis: RedisCacheService,
  ) {}

  async execute(refreshToken: string) {
    try {
      const payload = await this.jwtValidation.validateToken(refreshToken);

      if ((payload as any).token_type !== "refresh") {
        return ResponseBuilder.error(
          { message: "Invalid token type", code: "UNAUTHENTICATED", statusCode: 401 },
        );
      }

      // Blacklist the old refresh token
      if (payload.jti) {
        await this.redis.blacklistToken(payload.jti as string, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
      }

      const user = await this.userRepo.findById(payload.sub);
      if (!user) {
        return ResponseBuilder.error(
          { message: "User not found", code: "NOT_FOUND", statusCode: 404 },
        );
      }

      const tokens = await this.jwtService.generateTokens({
        id: user.id!,
        email: user.email,
        roles: user.roles as string[],
        fullName: user.full_name,
        username: user.username,
      });

      // Update session
      const session = await this.sessionService.getSessionByJti(
        payload.jti as string,
      );
      if (session) {
        await this.sessionService.mapTokenToSession(
          session.session_id,
          tokens.access_jti,
          tokens.expires_in,
        );
      }

      this.logger.info("Token refreshed successfully", { userId: user.id });

      return ResponseBuilder.success(
        {
          tokens: {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expires_in: tokens.expires_in,
            token_type: tokens.token_type,
          },
        },
        "Token refreshed successfully",
      );
    } catch (error) {
      this.logger.error("Token refresh failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.error(
        { message: "Invalid or expired refresh token", code: "UNAUTHENTICATED", statusCode: 401 },
      );
    }
  }
}
