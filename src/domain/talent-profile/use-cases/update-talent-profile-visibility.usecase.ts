import { Injectable } from "@nestjs/common";
import { AccountType, ProfileVisibility } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TalentProfileData } from "../interface/talent-profile.interface";

export interface UpdateVisibilityInput {
  userId: string;
  visibility: ProfileVisibility;
}

@Injectable()
export class UpdateTalentProfileVisibilityUseCase {
  private readonly logger = new StructuredLogger(
    UpdateTalentProfileVisibilityUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
  ) {}

  async execute(
    data: UpdateVisibilityInput,
  ): Promise<IApiResponse<TalentProfileData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "userId"));
      }

      if (user.account_type !== AccountType.TALENT) {
        return ResponseBuilder.error(
          createBadRequestError("Only talent accounts can manage visibility"),
        );
      }

      const profile = await this.talentProfileRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const updated = await this.talentProfileRepo.save(
        profile.update({ visibility: data.visibility }),
      );

      this.logger.info("Talent profile visibility updated", {
        userId: data.userId,
        visibility: data.visibility,
      });

      return ResponseBuilder.success(
        updated.toJSON(),
        "Talent profile visibility updated successfully",
      );
    } catch (error) {
      this.logger.error("Update talent profile visibility failed", error);
      return ResponseBuilder.internalError(
        "Failed to update talent profile visibility",
      );
    }
  }
}
