import { Injectable } from "@nestjs/common";
import { AccountType, UserRole } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { MarkReferredProfileCompleteUseCase } from "@/domain/referral/use-cases/mark-referred-profile-complete.usecase";
import { NotifySavedSearchMatchUsecase } from "@/domain/talent-profile/use-cases/notify-saved-search-match.usecase";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { CompleteTalentRegistrationDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AuthMetadata,
  CompleteTalentProfileData,
} from "../interface/auth.interface";

/**
 * CompleteTalentProfileUseCase
 * Completes the talent profile for a user who signed up via Google
 * Updates the partial profile seeded at sign-up, or creates one if missing
 */
@Injectable()
export class CompleteTalentProfileUseCase {
  private readonly logger = new StructuredLogger(
    CompleteTalentProfileUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly markReferredProfileCompleteUseCase: MarkReferredProfileCompleteUseCase,
    private readonly notifySavedSearchMatchUsecase: NotifySavedSearchMatchUsecase,
  ) {}

  async execute(
    dto: CompleteTalentRegistrationDto,
    userId: string,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<CompleteTalentProfileData>> {
    try {
      const user = await this.userRepo.findByIdDomain(userId);
      if (!user) {
        return ResponseBuilder.error(createBadRequestError("User not found"));
      }

      if (user.account_type !== AccountType.TALENT) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Only talent accounts can complete a talent profile",
          ),
        );
      }

      const existing = await this.talentProfileRepo.findByUserId(user.id);
      let profile;

      if (existing) {
        profile = await this.talentProfileRepo.save(
          existing.update({
            first_name: dto.firstName || existing.first_name,
            last_name: dto.lastName || existing.last_name,
            country: dto.country ?? existing.country,
            phone: dto.phone ?? existing.phone,
            professional_title: dto.professionalTitle,
            years_of_experience: dto.yearsOfExperience,
            skills: dto.skills,
            state_of_residence: dto.stateOfResidence,
            gender: dto.gender,
            employment_type: dto.employmentType,
            work_preference: dto.workPreference,
            resume_url: dto.resumeUrl,
            portfolio_url: dto.portfolioUrl,
            linkedin_url: dto.linkedinUrl,
          }),
        );
      } else {
        if (!dto.firstName || !dto.lastName) {
          return ResponseBuilder.error(
            createBadRequestError(
              "First and last name are required to complete your profile",
            ),
          );
        }
        profile = this.talentProfileRepo.toDomain(
          await this.talentProfileRepo.create({
            user_id: user.id,
            first_name: dto.firstName,
            last_name: dto.lastName,
            country: dto.country,
            phone: dto.phone,
            professional_title: dto.professionalTitle,
            years_of_experience: dto.yearsOfExperience,
            skills: dto.skills,
            state_of_residence: dto.stateOfResidence,
            gender: dto.gender,
            employment_type: dto.employmentType,
            work_preference: dto.workPreference,
            resume_url: dto.resumeUrl,
            portfolio_url: dto.portfolioUrl,
            linkedin_url: dto.linkedinUrl,
          }),
        );
      }

      const updatedUser = await this.userRepo.save(
        user.update({
          terms_accepted: true,
          roles: [UserRole.USER, UserRole.TALENT],
        }),
      );

      await this.markReferredProfileCompleteUseCase.execute({
        userId: user.id,
      });

      this.logger.info("Talent profile completed", {
        userId: user.id,
        email: user.email,
        ip_address: payload?.ip_address,
      });

      // Phase 3 (3.4): alert employers whose saved searches match.
      void this.notifySavedSearchMatchUsecase.execute(profile);

      return ResponseBuilder.success(
        {
          user: updatedUser.toJSON(),
          profile: profile.toJSON(),
        },
        "Talent profile completed successfully",
      );
    } catch (error) {
      this.logger.error("Talent profile completion failed", error);
      return ResponseBuilder.internalError("Failed to complete talent profile");
    }
  }
}
