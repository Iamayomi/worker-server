import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EducationRepository } from "@/infrastructure/database/talent-education/education.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListEducationsData } from "../interface/education.interface";

@Injectable()
export class ListEducationsUseCase {
  private readonly logger = new StructuredLogger(ListEducationsUseCase.name);

  constructor(private readonly educationRepo: EducationRepository) {}

  async execute(
    talentProfileId: string,
  ): Promise<IApiResponse<ListEducationsData>> {
    try {
      const entities = await this.educationRepo.listByTalentProfile(
        talentProfileId,
      );

      return ResponseBuilder.success(
        {
          items: entities.map((entity) =>
            this.educationRepo.toDomain(entity).toJSON(),
          ),
        },
        "Education retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List education failed", error);
      return ResponseBuilder.internalError("Failed to retrieve education");
    }
  }
}
