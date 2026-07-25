import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { PasswordUtils } from "@/common/utils/password.utils";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import {
  ResponseBuilder,
  createUnauthenticatedError,
} from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { canUserLogin, UserStatus } from "@/common";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { LoginDto } from "@/presentation/auth/dto";

export interface LoginMetadata {
  ip_address?: string;
  device_info?: string;
}

@Injectable()
export class LoginUseCase {
  private readonly logger = new StructuredLogger(LoginUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(input: LoginDto, metadata?: LoginMetadata) {
    try {
      const { email, password } = input;
      const ip_address = metadata?.ip_address;
      const device_info = metadata?.device_info;

      const user = await this.userRepo.findByEmail(email);
      if (!user) {
        return ResponseBuilder.error(
          createUnauthenticatedError("Invalid email or password"),
        );
      }

      if (!canUserLogin(user.status as UserStatus)) {
        return ResponseBuilder.error(
          createUnauthenticatedError(
            `Account is ${user.status}. Please contact support.`,
          ),
        );
      }

      if (!user.password_hash) {
        return ResponseBuilder.error(
          createUnauthenticatedError(
            "This account uses social login. Please sign in with Google.",
          ),
        );
      }

      const isPasswordValid = await this.passwordUtils.compare(
        password,
        user.password_hash,
      );

      if (!isPasswordValid) {
        return ResponseBuilder.error(
          createUnauthenticatedError("Invalid email or password"),
        );
      }

      // Update last login
      await this.userRepo.save(
        user.update({ last_login_at: new Date() } as any),
      );

      const tokens = await this.jwtService.generateTokens({
        id: user.id!,
        email: user.email,
        roles: user.roles as string[],
        fullName: user.full_name,
        username: user.username,
      });

      const session = await this.sessionService.createSession({
        user_id: user.id!,
        device_info: device_info || "unknown",
        ip_address: ip_address || "unknown",
        refresh_token: tokens.refresh_token,
      });

      await this.sessionService.mapTokenToSession(
        session.session_id,
        tokens.access_jti,
        tokens.expires_in,
      );

      // Emit event
      await this.authPublisher.userLogin(user.id!, user.email, "email", ip_address);

      this.logger.info("User logged in successfully", {
        userId: user.id,
        email: user.email,
      });

      return ResponseBuilder.success(
        {
          user: user.toJSON(),
          tokens: {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expires_in: tokens.expires_in,
            token_type: tokens.token_type,
          },
          session_id: session.session_id,
        },
        "Login successful",
      );
    } catch (error) {
      this.logger.error(
        "Login failed",
        error instanceof Error ? error : new Error(String(error)),
      );
      return ResponseBuilder.internalError("Login failed");
    }
  }
}
