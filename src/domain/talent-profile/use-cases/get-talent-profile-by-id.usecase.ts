import { Injectable } from "@nestjs/common";
import {
  PlanType,
  ProfileVisibility,
  AnalyticsEventType,
  AnalyticsTargetType,
  UserRole,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { RecordAnalyticsEventUseCase } from "@/domain/analytics/use-cases/record-analytics-event.usecase";
import { ViewerContext } from "@/domain/analytics/interface/analytics.interface";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TalentProfileData } from "../interface/talent-profile.interface";

/**
 * GetTalentProfileByIdUseCase
 * Returns a talent profile by profile ID (public lookup, e.g. when a client
 * reviews an application).
 *
 * Phase 3 (3.2): viewers without a Pro+ plan (or anonymous visitors) get a
 * redacted preview — contact details (phone, resume) are withheld. Owners,
 * admins and Pro+ subscribers see the full profile.
 */
@Injectable()
export class GetTalentProfileByIdUseCase {
  private readonly logger = new StructuredLogger(
    GetTalentProfileByIdUseCase.name,
  );

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly recordEventUseCase: RecordAnalyticsEventUseCase,
    private readonly planGuard: PlanGuardUseCase,
    private readonly userRepo: UserRepository,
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

      const full = profile.toJSON();
      if (await this.canSeeContactDetails(profile.user_id, viewer)) {
        return ResponseBuilder.success(
          full,
          "Talent profile retrieved successfully",
        );
      }
      const preview: TalentProfileData = {
        ...full,
        phone: undefined,
        resumeUrl: undefined,
      };
      return ResponseBuilder.success(
        { ...preview, redacted: true },
        "Talent profile preview retrieved. Upgrade to Pro to unlock contact details.",
      );
    } catch (error) {
      this.logger.error("Get talent profile by id failed", error);
      return ResponseBuilder.internalError("Failed to retrieve talent profile");
    }
  }

  private async canSeeContactDetails(
    ownerUserId: string,
    viewer?: ViewerContext & { userId?: string },
  ): Promise<boolean> {
    const viewerId = viewer?.userId;
    // Owners always see their own contact details.
    if (viewerId && viewerId === ownerUserId) return true;
    if (!viewerId) return false;
    // Staff bypass the paywall for moderation/support.
    if (
      await this.userRepo.hasAnyRole(viewerId, [
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
        UserRole.SUPPORT,
        UserRole.MODERATOR,
      ])
    ) {
      return true;
    }
    return this.planGuard.hasPlan(viewerId, PlanType.PRO);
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
