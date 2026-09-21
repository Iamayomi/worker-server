import { Injectable } from "@nestjs/common";
import { UserBadgeRepository } from "@/infrastructure/database/user-badge/user-badge.repository";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { BadgeStatus } from "@/common";
import type { PublicBadgeData } from "@/domain/user-badge/interface/badge.interface";
import { badgeLabel } from "@/domain/user-badge/policies/badge.policy";

/**
 * GetPublicBadgeUseCase
 * Read-only, unauthenticated lookup of a user's *active* badge so public
 * profile pages can render the Verified badge without leaking pending or
 * rejected states. Expired badges are never exposed.
 */
@Injectable()
export class GetPublicBadgeUseCase {
  constructor(private readonly badgeRepo: UserBadgeRepository) {}

  async execute(
    userId: string,
  ): Promise<IApiResponse<{ badge: PublicBadgeData | null }>> {
    if (!userId) {
      return ResponseBuilder.error(
        createBadRequestError("user_id is required"),
      );
    }

    const badge = await this.badgeRepo.findByUserId(userId);
    if (
      !badge ||
      badge.status !== BadgeStatus.ACTIVE ||
      badge.expires_at == null ||
      badge.expires_at.getTime() <= Date.now()
    ) {
      return ResponseBuilder.success({ badge: null }, "No active badge");
    }

    const data: PublicBadgeData = {
      badgeTier: badge.tier,
      badgeLabel: badgeLabel(badge.tier),
      badgeExpiresAt: badge.expires_at.toISOString(),
    };

    return ResponseBuilder.success({ badge: data }, "Badge retrieved");
  }
}
