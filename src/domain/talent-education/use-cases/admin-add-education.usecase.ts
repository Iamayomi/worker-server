import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { EducationRepository } from "@/infrastructure/database/talent-education/education.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Education } from "../entities/education.entity";
import { EducationData } from "../interface/education.interface";
import { AdminAddEducationDto } from "@/presentation/talent-education/dto";

@Injectable()
export class AdminAddEducationUseCase {
  private readonly logger = new StructuredLogger(AdminAddEducationUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly educationRepo: EducationRepository,
  ) {}

  async execute(
    data: AdminAddEducationDto,
  ): Promise<IApiResponse<EducationData>> {
    try {
      const talent = await this.talentProfileRepo.findById(
        data.talentProfileId,
      );
      if (!talent) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }

      const education = Education.create({
        talent_id: data.talentProfileId,
        institution: data.institution,
        degree: data.degree,
        field_of_study: data.fieldOfStudy,
        start_date: new Date(data.startDate),
        end_date: data.endDate ? new Date(data.endDate) : undefined,
        is_current: data.isCurrent ?? false,
        grade: data.grade,
        description: data.description,
      });

      const created = await this.educationRepo.create(
        this.educationRepo.toPersistence(education),
      );

      return ResponseBuilder.success(
        this.educationRepo.toDomain(created).toJSON(),
        "Education added successfully",
      );
    } catch (error) {
      this.logger.error("Admin add education failed", error);
      return ResponseBuilder.internalError("Failed to add education");
    }
  }
}
