import { Injectable } from "@nestjs/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { UserDocumentRepository } from "@/infrastructure/database/user-document/user-document.repository";
import { UserBadgeRepository } from "@/infrastructure/database/user-badge/user-badge.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createInvalidError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { BadgeStatus, BadgeTier, VerificationDecision } from "@/common";
import type { AdminReviewVerificationData } from "../interface/verification.interface";

export interface ReviewVerificationInput {
  reviewerId: string;
  verificationId: string;
  decision: VerificationDecision;
  note?: string;
}

/**
 * ReviewVerificationUseCase
 * Admin decision on a pending document verification. Approving lets the user
 * pay for a badge; rejecting always revokes an active badge immediately
 * (revocation beats payment) and blocks purchase until resubmission. The
 * badge revocation is applied to the separate user_badges row.
 */
@Injectable()
export class ReviewVerificationUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly documentRepo: UserDocumentRepository,
    private readonly badgeRepo: UserBadgeRepository,
  ) {}

  async execute(
    input: ReviewVerificationInput,
  ): Promise<IApiResponse<AdminReviewVerificationData>> {
    if (
      input.decision !== VerificationDecision.APPROVE &&
      input.decision !== VerificationDecision.REJECT
    ) {
      return ResponseBuilder.error(
        createInvalidError("decision", "must be approve or reject"),
      );
    }

    const record = await this.documentRepo.findDomainById(input.verificationId);
    if (!record) {
      return ResponseBuilder.error(createNotFoundError("Verification", "id"));
    }

    const updated =
      input.decision === VerificationDecision.APPROVE
        ? record.approve(input.reviewerId, input.note)
        : record.reject(input.reviewerId, input.note);

    const saved = await this.documentRepo.updateFromPersistence(
      input.verificationId,
      updated,
    );

    const now = new Date();
    let badge = await this.badgeRepo.findByUserId(saved.user_id);
    if (
      badge &&
      input.decision === VerificationDecision.REJECT &&
      badge.isActive(now)
    ) {
      const revoked = badge.revoke(now);
      if (badge.id != null) {
        badge = await this.badgeRepo.updateFromPersistence(badge.id, revoked);
      }
    }

    const user = await this.userRepo.findByIdDomain(saved.user_id);
    const data: AdminReviewVerificationData = {
      id: saved.id ?? input.verificationId,
      userId: saved.user_id,
      email: user?.email ?? null,
      verificationStatus: saved.verification_status,
      badgeTier: badge?.tier ?? BadgeTier.NONE,
      badgeStatus: badge?.status ?? BadgeStatus.NONE,
      badgeExpiresAt: badge?.expires_at ? badge.expires_at.toISOString() : null,
      reviewedAt: saved.reviewed_at ? saved.reviewed_at.toISOString() : null,
      reviewedBy: saved.reviewed_by,
      note: saved.verification_notes,
    };

    return ResponseBuilder.success(
      data,
      input.decision === VerificationDecision.APPROVE
        ? "Documents verified; user can now purchase the badge"
        : "Verification rejected; any active badge has been revoked",
    );
  }
}
