import {
  BadgeStatus,
  BadgeTier,
  DocumentType,
  VerificationStatus,
} from "@/common";
import type { User as DomainUser } from "@/domain/user/entities/user.entity";
import type { UserDocument } from "@/domain/user-document/entities/user-document.entity";
import type { UserBadge } from "@/domain/user-badge/entities/user-badge.entity";
import type { VerificationData } from "@/domain/user-document/interface/verification.interface";
import {
  BADGE_DURATION_DAYS,
  badgeLabel,
  badgePriceNgn,
  resolveBadgeTier,
} from "@/domain/user-badge/policies/badge.policy";

/**
 * Verification policy.
 *
 * Document verification is the free gate: a user submits proof of identity
 * (talent) or business registration / background info (client) and an admin
 * verifies it before they are allowed to *pay* for a badge. The badge itself
 * is the paid display layer on top of a verified document record and lives in
 * the user-badge module (see {@link badge.policy}).
 *
 * A failed document verification blocks badge purchase entirely until the
 * documents are re-approved. Renewal is monthly (30 days); a revoked badge
 * must be re-verified before it can be bought again.
 */
/**
 * Document types a user may submit, keyed by their eligible badge tier.
 * Clients (gold) must prove their business; talents prove identity.
 */
export function allowedDocumentTypes(eligibleTier: BadgeTier): DocumentType[] {
  return eligibleTier === BadgeTier.GOLD
    ? [
        DocumentType.BUSINESS_REGISTRATION,
        DocumentType.TAX_CERTIFICATE,
        DocumentType.UTILITY_BILL,
        DocumentType.OTHER,
      ]
    : eligibleTier === BadgeTier.BLUE
      ? [
          DocumentType.PASSPORT,
          DocumentType.NATIONAL_ID,
          DocumentType.DRIVING_LICENCE,
          DocumentType.OTHER,
        ]
      : [];
}

export function buildVerificationView(
  verification: UserDocument | null,
  badge: UserBadge | null,
  user: DomainUser,
  now: Date,
): VerificationData {
  const eligibleTier = resolveBadgeTier(user.account_type);
  const price = badgePriceNgn(eligibleTier);

  const rawBadgeStatus = badge?.status ?? BadgeStatus.NONE;
  const badgeExpiresAt = badge?.expires_at ?? null;
  const badgeActive =
    rawBadgeStatus === BadgeStatus.ACTIVE &&
    badgeExpiresAt != null &&
    badgeExpiresAt.getTime() > now.getTime();
  const badgeStatus = badgeActive
    ? BadgeStatus.ACTIVE
    : rawBadgeStatus === BadgeStatus.NONE && badgeExpiresAt
      ? BadgeStatus.EXPIRED
      : rawBadgeStatus;

  const reasons: string[] = [];
  const docStatus =
    verification?.verification_status ?? VerificationStatus.UNVERIFIED;
  if (docStatus !== VerificationStatus.VERIFIED) {
    reasons.push(
      docStatus === VerificationStatus.PENDING
        ? "Documents are under review; the badge unlocks once approved"
        : docStatus === VerificationStatus.REJECTED
          ? "Document verification was rejected, please resubmit"
          : "Document verification required before purchasing the badge",
    );
  }
  if (badgeActive) reasons.push("Badge is already active until it expires");
  if (
    !badgeStatus ||
    badgeStatus === BadgeStatus.NONE ||
    badgeStatus === BadgeStatus.EXPIRED
  ) {
    reasons.push("Badge has not been purchased");
  }

  const canPurchase =
    docStatus === VerificationStatus.VERIFIED &&
    !badgeActive &&
    eligibleTier !== BadgeTier.NONE;

  const hasPendingPayment =
    rawBadgeStatus === BadgeStatus.PENDING && badge?.tx_ref != null;
  if (hasPendingPayment) {
    reasons.push("A badge payment is pending confirmation");
  }

  const hasBadgeRecord =
    badgeActive ||
    rawBadgeStatus === BadgeStatus.PENDING ||
    rawBadgeStatus === BadgeStatus.EXPIRED ||
    (badge?.tier ?? BadgeTier.NONE) !== BadgeTier.NONE;
  const badgeTier = hasBadgeRecord
    ? (badge?.tier ?? BadgeTier.NONE)
    : BadgeTier.NONE;

  return {
    verificationStatus: docStatus,
    verificationType: verification?.verification_type ?? null,
    badgeTier,
    badgeStatus,
    badgeLabel: badgeLabel(badgeTier),
    badgeExpiresAt: badgeExpiresAt ? badgeExpiresAt.toISOString() : null,
    badgePurchasedAt: badge?.purchased_at
      ? badge.purchased_at.toISOString()
      : null,
    documentUrls: verification?.document_urls ?? [],
    documentTypes: verification?.document_types ?? [],
    notes: verification?.verification_notes ?? null,
    submittedAt: verification?.submitted_at
      ? verification.submitted_at.toISOString()
      : null,
    reviewedAt: verification?.reviewed_at
      ? verification.reviewed_at.toISOString()
      : null,
    eligibleTier,
    eligibleDocumentTypes: allowedDocumentTypes(eligibleTier),
    badgePriceNgn: price,
    badgeDurationDays: BADGE_DURATION_DAYS,
    canPurchase,
    reasons,
  };
}
