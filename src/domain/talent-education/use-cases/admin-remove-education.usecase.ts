import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EducationRepository } from "@/infrastructure/database/talent-education/education.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class AdminRemoveEducationUseCase {
  private readonly logger = new StructuredLogger(
    AdminRemoveEducationUseCase.name,
  );

  constructor(private readonly educationRepo: EducationRepository) {}

  async execute(data: {
    id: string;
    talentProfileId: string;
  }): Promise<IApiResponse<{ removed: boolean }>> {
    try {
      const entity = await this.educationRepo.findById(data.id);
      if (!entity) {
        return ResponseBuilder.error(createNotFoundError("Education", "id"));
      }

      const education = this.educationRepo.toDomain(entity);
      if (education.talent_id !== data.talentProfileId) {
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
      this.logger.error("Admin remove education failed", error);
      return ResponseBuilder.internalError("Failed to remove education");
    }
  }
}
