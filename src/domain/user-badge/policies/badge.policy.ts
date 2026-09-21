import { AccountType, BadgeTier } from "@/common";

/**
 * Badge policy (paid display layer).
 *
 * A Verified badge sits on top of a verified document record:
 * - talent (blue)  -> one-time ₦2,000 / month
 * - client (gold)  -> one-time ₦8,000 / month
 */
export const BADGE_PREFIX = "BADGE-";
export const BADGE_DURATION_DAYS = 30;

export const BADGE_PRICES_NGN: Record<
  Exclude<BadgeTier, BadgeTier.NONE>,
  number
> = {
  [BadgeTier.BLUE]: 2000,
  [BadgeTier.GOLD]: 8000,
};

export const BADGE_LABELS: Record<
  Exclude<BadgeTier, BadgeTier.NONE>,
  string
> = {
  [BadgeTier.BLUE]: "Verified Professional",
  [BadgeTier.GOLD]: "Verified Employer",
};

export function resolveBadgeTier(accountType: AccountType): BadgeTier {
  if (accountType === AccountType.CLIENT) return BadgeTier.GOLD;
  if (accountType === AccountType.TALENT) return BadgeTier.BLUE;
  return BadgeTier.NONE;
}

export function badgePriceNgn(tier: BadgeTier): number | null {
  if (tier === BadgeTier.NONE) return null;
  return BADGE_PRICES_NGN[tier];
}

export function badgeLabel(tier: BadgeTier): string | null {
  if (tier === BadgeTier.NONE) return null;
  return BADGE_LABELS[tier];
}

export function badgeInvoicePlan(tier: BadgeTier): string {
  if (tier === BadgeTier.NONE) return "badge_none";
  return `badge_${tier}`;
}
