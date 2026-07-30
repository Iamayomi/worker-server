import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TalentDashboardData } from "../interface/talent.interface";

interface TalentDashboardInput {
  userId: string;
}

const COMPLETENESS_FIELDS: string[] = [
  "first_name",
  "last_name",
  "professional_title",
  "bio",
  "country",
  "phone",
  "years_of_experience",
  "employment_type",
  "work_preference",
  "skills",
  "portfolio_url",
  "linkedin_url",
  "github_url",
  "avatar_url",
  "languages",
  "availability_status",
];

@Injectable()
export class GetTalentDashboardUseCase {
  private readonly logger = new StructuredLogger(
    GetTalentDashboardUseCase.name,
  );

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly applicationRepo: ApplicationRepository,
  ) {}

  async execute(data: TalentDashboardInput): Promise<IApiResponse<TalentDashboardData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Talent", "userId"));
      }

      const props = profile.snapshot() as unknown as Record<string, unknown>;
      const filled = COMPLETENESS_FIELDS.filter(
        f => props[f] !== null && props[f] !== undefined && props[f] !== "",
      ).length;
      const profileCompleteness = Math.round(
        (filled / COMPLETENESS_FIELDS.length) * 100,
      );

      const applications = await this.applicationRepo.findByTalentId(
        profile.id!,
      );

      return ResponseBuilder.success(
        {
          profile_completeness: profileCompleteness,
          profile_views: 0,
          applications_sent: applications.length,
          saved_jobs: 0,
        },
        "Talent dashboard retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get talent dashboard failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve talent dashboard",
      );
    }
  }
}
