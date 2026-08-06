import { Injectable } from "@nestjs/common";
import {
  ProfileVisibility,
  AnalyticsEventType,
  AnalyticsTargetType,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { RecordAnalyticsEventUseCase } from "@/domain/analytics/use-cases/record-analytics-event.usecase";
import { ViewerContext } from "@/domain/analytics/interface/analytics.interface";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TalentProfileData } from "../interface/talent-profile.interface";

/**
 * GetTalentProfileByIdUseCase
 * Returns a talent profile by profile ID (public lookup, e.g. when a client
 * reviews an application).
 */
@Injectable()
export class GetTalentProfileByIdUseCase {
  private readonly logger = new StructuredLogger(
    GetTalentProfileByIdUseCase.name,
  );

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly recordEventUseCase: RecordAnalyticsEventUseCase,
  ) {}

  async execute(
    profileId: string,
    viewer?: ViewerContext & { userId?: string },
  ): Promise<IApiResponse<TalentProfileData>> {
    try {
      const entity = await this.talentProfileRepo.findById(profileId);
      if (!entity) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }

      const profile = this.talentProfileRepo.toDomain(entity);
      if (profile.visibility === ProfileVisibility.PRIVATE) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }

      this.recordView(profileId, viewer);

      return ResponseBuilder.success(
        profile.toJSON(),
        "Talent profile retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get talent profile by id failed", error);
      return ResponseBuilder.internalError("Failed to retrieve talent profile");
    }
  }

  private recordView(
    profileId: string,
    viewer?: ViewerContext & { userId?: string },
  ): void {
    void this.recordEventUseCase.execute({
      event_type: AnalyticsEventType.PROFILE_VIEW,
      target_type: AnalyticsTargetType.TALENT_PROFILE,
      target_id: profileId,
      actor: viewer?.userId
        ? { userId: viewer.userId, accountType: viewer.accountType }
        : null,
      ip_address: viewer?.ip_address ?? null,
      user_agent: viewer?.user_agent ?? null,
    });
  }
}
