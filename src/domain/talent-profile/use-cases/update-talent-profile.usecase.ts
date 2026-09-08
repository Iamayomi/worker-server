import { Injectable } from "@nestjs/common";
import { AccountType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UpdateTalentProfileDto } from "@/presentation/talent-profile/dto/talent-profile.dto";
import { TalentProfileData } from "../interface/talent-profile.interface";
import type { TalentProfileProps } from "../interface/talent-profile.interface";
import { NotifySavedSearchMatchUsecase } from "./notify-saved-search-match.usecase";

/**
 * UpdateTalentProfileUseCase
 * Updates the authenticated talent's own profile fields.
 */
@Injectable()
export class UpdateTalentProfileUseCase {
  private readonly logger = new StructuredLogger(
    UpdateTalentProfileUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly notifySavedSearchMatchUsecase: NotifySavedSearchMatchUsecase,
  ) {}

  async execute(
    dto: UpdateTalentProfileDto,
    userId: string,
  ): Promise<IApiResponse<TalentProfileData>> {
    try {
      const user = await this.userRepo.findByIdDomain(userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "userId"));
      }

      if (user.account_type !== AccountType.TALENT) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Only talent accounts can update a talent profile",
          ),
        );
      }

      const profile = await this.talentProfileRepo.findByUserId(userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const patch: Partial<TalentProfileProps> = {};
      if (dto.firstName !== undefined) patch.first_name = dto.firstName;
      if (dto.lastName !== undefined) patch.last_name = dto.lastName;
      if (dto.country !== undefined) patch.country = dto.country;
      if (dto.stateOfResidence !== undefined)
        patch.state_of_residence = dto.stateOfResidence;
      if (dto.gender !== undefined) patch.gender = dto.gender;
      if (dto.phone !== undefined) patch.phone = dto.phone;
      if (dto.professionalTitle !== undefined)
        patch.professional_title = dto.professionalTitle;
      if (dto.bio !== undefined) patch.bio = dto.bio;
      if (dto.yearsOfExperience !== undefined)
        patch.years_of_experience = dto.yearsOfExperience;
      if (dto.employmentType !== undefined)
        patch.employment_type = dto.employmentType;
      if (dto.workPreference !== undefined)
        patch.work_preference = dto.workPreference;
      if (dto.skills !== undefined) patch.skills = dto.skills;
      if (dto.salaryMin !== undefined) patch.salary_min = dto.salaryMin;
      if (dto.salaryMax !== undefined) patch.salary_max = dto.salaryMax;
      if (dto.salaryCurrency !== undefined)
        patch.salary_currency = dto.salaryCurrency;
      if (dto.availabilityDate !== undefined)
        patch.availability_date = dto.availabilityDate;
      if (dto.openToWork !== undefined) patch.open_to_work = dto.openToWork;
      if (dto.resumeUrl !== undefined) patch.resume_url = dto.resumeUrl;
      if (dto.portfolioUrl !== undefined)
        patch.portfolio_url = dto.portfolioUrl;
      if (dto.linkedinUrl !== undefined) patch.linkedin_url = dto.linkedinUrl;
      if (dto.avatarUrl !== undefined) patch.avatar_url = dto.avatarUrl;

      const updated = await this.talentProfileRepo.save(profile.update(patch));

      this.logger.info("Talent profile updated", { userId });

      // Phase 3 (3.4): alert employers whose saved searches match. Never
      // blocks the write.
      void this.notifySavedSearchMatchUsecase.execute(updated);

      return ResponseBuilder.success(
        updated.toJSON(),
        "Talent profile updated successfully",
      );
    } catch (error) {
      this.logger.error("Update talent profile failed", error);
      return ResponseBuilder.internalError("Failed to update talent profile");
    }
  }
}
