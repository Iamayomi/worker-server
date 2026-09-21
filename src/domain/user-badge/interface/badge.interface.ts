import type { BadgeStatus, BadgeTier } from "@/common";

export interface UserBadgeProps {
  id?: string;
  user_id: string;
  tier: BadgeTier;
  status: BadgeStatus;
  tx_ref: string | null;
  purchased_at: Date | null;
  expires_at: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface PurchaseBadgeData {
  checkoutUrl: string;
  txRef: string;
  tier: BadgeTier;
  priceNgn: number;
}

export interface PublicBadgeData {
  badgeTier: BadgeTier;
  badgeLabel: string | null;
  badgeExpiresAt: string | null;
}
