import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { EducationRepository } from "@/infrastructure/database/talent-education/education.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListEducationsData } from "../interface/education.interface";

@Injectable()
export class ListMyEducationsUseCase {
  private readonly logger = new StructuredLogger(ListMyEducationsUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly educationRepo: EducationRepository,
  ) {}

  async execute(userId: string): Promise<IApiResponse<ListEducationsData>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const entities = await this.educationRepo.listByTalentProfile(talent.id);

      return ResponseBuilder.success(
        {
          items: entities.map((entity) =>
            this.educationRepo.toDomain(entity).toJSON(),
          ),
        },
        "Education retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List my education failed", error);
      return ResponseBuilder.internalError("Failed to retrieve education");
    }
  }
}
