import { BadgeStatus, BadgeTier } from "@/common";
import type { UserBadgeProps } from "../interface/badge.interface";
import { UserBadge } from "./user-badge.entity";

/**
 * A brand-new, no-badge record for a user. Created lazily at the first badge
 * purchase so there is no badge row until a payment is actually initiated.
 */
export function emptyUserBadge(userId: string): UserBadge {
  const props: UserBadgeProps = {
    user_id: userId,
    tier: BadgeTier.NONE,
    status: BadgeStatus.NONE,
    tx_ref: null,
    purchased_at: null,
    expires_at: null,
  };
  return UserBadge.create(props);
}
