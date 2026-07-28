import { Inject, Injectable } from "@nestjs/common";
import { UserRole, AccountType, RegistrationStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import {
  USER_REPOSITORY,
  TALENT_PROFILE_REPOSITORY,
} from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { CompleteTalentProfileDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AuthMetadata,
  CompleteTalentProfileData,
} from "../interface/auth.interface";

@Injectable()
export class CompleteTalentProfileUseCase {
  private readonly logger = new StructuredLogger(
    CompleteTalentProfileUseCase.name,
  );

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    @Inject(TALENT_PROFILE_REPOSITORY)
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(
    data: CompleteTalentProfileDto & { userId: string },
    payload?: AuthMetadata,
  ): Promise<IApiResponse<CompleteTalentProfileData>> {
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

      const profile = await this.talentProfileRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("TalentProfile", "userId", "Profile not found"),
        );
      }

      const updatedProfile = profile.update({
        professional_title: data.professionalTitle,
        years_of_experience: data.yearsOfExperience,
        skills: data.skills,
        employment_type: data.employmentType,
        work_preference: data.workPreference,
        resume_url: data.resumeUrl,
        portfolio_url: data.portfolioUrl,
        linkedin_url: data.linkedinUrl,
      });
      await this.talentProfileRepo.save(updatedProfile);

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

      this.logger.info("Talent profile completed", {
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
        nextStep: 0,
      });
    } catch (error) {
      this.logger.error("Complete talent profile failed", error);
      return ResponseBuilder.internalError("Failed to complete profile");
    }
  }
}
