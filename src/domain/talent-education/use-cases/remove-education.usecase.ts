import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { EducationRepository } from "@/infrastructure/database/talent-education/education.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class RemoveEducationUseCase {
  private readonly logger = new StructuredLogger(RemoveEducationUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly educationRepo: EducationRepository,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<{ removed: boolean }>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const entity = await this.educationRepo.findById(data.id);
      if (!entity) {
        return ResponseBuilder.error(createNotFoundError("Education", "id"));
      }

      const education = this.educationRepo.toDomain(entity);
      if (education.talent_id !== talent.id) {
        return ResponseBuilder.error(
          createForbiddenError("Education", "ownership"),
        );
      }

      await this.educationRepo.softDeleteById(data.id);

      return ResponseBuilder.success(
        { removed: true },
        "Education removed successfully",
      );
    } catch (error) {
      this.logger.error("Remove education failed", error);
      return ResponseBuilder.internalError("Failed to remove education");
    }
  }
}
