import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FollowRepository } from "@/infrastructure/database/follows/follow.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { SuggestFollowsData } from "../interface/follows.interface";

interface SuggestFollowsInput {
  userId: string;
  search?: string;
  page: number;
  limit: number;
}

/**
 * SuggestFollowsUseCase
 * "People you may know": recommends users to connect with (follow) based on
 * mutual connections, shared work experience, location, skills and industry.
 * The scoring and ordering happen in the database query.
 */
@Injectable()
export class SuggestFollowsUseCase {
  private readonly logger = new StructuredLogger(SuggestFollowsUseCase.name);

  constructor(
    private readonly followRepo: FollowRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    data: SuggestFollowsInput,
  ): Promise<IApiResponse<SuggestFollowsData>> {
    try {
      const page = Math.max(1, data.page);
      const limit = Math.min(50, Math.max(1, data.limit));

      const [talent, client] = await Promise.all([
        this.talentProfileRepo.findByUserId(data.userId),
        this.clientProfileRepo.findByUserId(data.userId),
      ]);

      let companies: string[] = [];
      if (talent?.id) {
        const experiences = await this.workExperienceRepo.listByTalentProfile(
          talent.id,
        );
        companies = [
          ...new Set(
            experiences
              .map(experience => experience.company_name)
              .filter((name): name is string => Boolean(name)),
          ),
        ];
      }

      const { suggestions, total } = await this.followRepo.suggestUsers({
        userId: data.userId,
        myCountry: talent?.country ?? client?.country ?? null,
        mySkills: (talent?.skills ?? []).filter(Boolean),
        myIndustry: client?.industry ?? null,
        myCompanies: companies,
        search: data.search?.trim() || null,
        page,
        limit,
      });

      return ResponseBuilder.success(
        {
          suggestions,
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Connection suggestions retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Suggest follows failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve connection suggestions",
      );
    }
  }
}
