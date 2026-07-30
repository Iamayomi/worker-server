import { Injectable } from "@nestjs/common";
import { RegistrationStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { CompleteClientProfileDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AuthMetadata,
  CompleteClientProfileData,
} from "../interface/auth.interface";

/**
 * CompleteClientProfileUseCase
 * Completes client profile after registration with company details
 * Updates client company profile, advances registration step, generates tokens and session
 */
@Injectable()
export class CompleteClientProfileUseCase {
  private readonly logger = new StructuredLogger(
    CompleteClientProfileUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly clientRepo: ClientRepository,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(
    data: CompleteClientProfileDto & { userId: string },
    payload?: AuthMetadata,
  ): Promise<IApiResponse<CompleteClientProfileData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(
          createNotFoundError("User", "id", "User not found"),
        );
      }

      if (
        user.registration_step !== 1 ||
        user.registration_status !== RegistrationStatus.IN_PROGRESS
      ) {
        return ResponseBuilder.error({
          message:
            "Profile completion not allowed at current registration stage",
          code: "BAD_REQUEST",
          statusCode: 400,
        });
      }

      const profile = await this.clientRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Client", "userId", "Profile not found"),
        );
      }

      const updatedProfile = profile.update({
        company_name: data.companyName,
        industry: data.industry,
        company_size: data.companySize,
        website: data.website,
        company_description: data.companyDescription,
      });
      await this.clientRepo.save(updatedProfile);

      const updatedUser = user.update({
        registration_step: 2,
        registration_status: RegistrationStatus.COMPLETED,
      });
      const savedUser = await this.userRepo.save(updatedUser);

      const tokens = await this.jwtService.generateTokens({
        id: savedUser.id,
        email: savedUser.email,
        accountType: savedUser.account_type,
        roles: savedUser.roles,
      });

      const session = await this.sessionService.createSession({
        user_id: savedUser.id,
        device_info: payload?.device_info || "",
        ip_address: payload?.ip_address || "",
        refresh_token: tokens.refresh_token,
      });

      await this.sessionService.mapTokenToSession(
        session.session_id,
        tokens.access_jti,
        tokens.expires_in,
      );

      await this.authPublisher.userUpdated(savedUser.id, {
        registration_step: 2,
        registration_status: RegistrationStatus.COMPLETED,
      });

      this.logger.info("Client profile completed", {
        userId: savedUser.id,
      });

      return ResponseBuilder.success({
        user: savedUser.toJSON(),
        tokens: {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
          expires_in: tokens.expires_in,
          token_type: tokens.token_type,
        },
        session_id: session.session_id,
        next_step: 0,
      });
    } catch (error) {
      this.logger.error("Complete client profile failed", error);
      return ResponseBuilder.internalError("Failed to complete profile");
    }
  }
}
