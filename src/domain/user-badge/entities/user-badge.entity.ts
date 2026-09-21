import { BadgeStatus, BadgeTier } from "@/common";
import { BADGE_DURATION_DAYS } from "../policies/badge.policy";
import type { UserBadgeProps } from "../interface/badge.interface";

/**
 * UserBadge domain entity.
 * Immutable value object holding the paid badge lifecycle (purchase -> active
 * -> expired). Document verification is tracked separately in UserDocument;
 * the badge is only ever granted on top of a verified document record. All
 * transitions are explicit methods so the state machine stays in one place.
 */
export class UserBadge {
  private constructor(private readonly props: UserBadgeProps) {}

  static create(props: UserBadgeProps): UserBadge {
    return new UserBadge({ ...props });
  }

  static fromPersistence(props: UserBadgeProps): UserBadge {
    return new UserBadge({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get tier(): BadgeTier {
    return this.props.tier;
  }

  get status(): BadgeStatus {
    return this.props.status;
  }

  get tx_ref(): string | null {
    return this.props.tx_ref;
  }

  get purchased_at(): Date | null {
    return this.props.purchased_at;
  }

  get expires_at(): Date | null {
    return this.props.expires_at;
  }

  isActive(now: Date): boolean {
    return (
      this.props.status === BadgeStatus.ACTIVE &&
      this.props.expires_at != null &&
      this.props.expires_at.getTime() > now.getTime()
    );
  }

  beginPurchase(tier: BadgeTier, txRef: string): UserBadge {
    return this.update({
      tier,
      status: BadgeStatus.PENDING,
      tx_ref: txRef,
    });
  }

  grant(now: Date): UserBadge {
    // Renewing extends from the existing expiry (when it is still in the
    // future) rather than resetting the clock, so an early renewal stacks.
    const base =
      this.props.expires_at && this.props.expires_at.getTime() > now.getTime()
        ? this.props.expires_at
        : now;
    return this.update({
      status: BadgeStatus.ACTIVE,
      purchased_at: now,
      expires_at: new Date(
        base.getTime() + BADGE_DURATION_DAYS * 24 * 60 * 60 * 1000,
      ),
      tx_ref: null,
    });
  }

  markFailed(now: Date): UserBadge {
    const keepActive = this.isActive(now);
    return this.update({
      status: keepActive ? BadgeStatus.ACTIVE : BadgeStatus.NONE,
      tx_ref: null,
    });
  }

  revoke(now: Date): UserBadge {
    if (!this.isActive(now)) return this;
    return this.update({
      status: BadgeStatus.EXPIRED,
      expires_at: now,
    });
  }

  update(patch: Partial<UserBadgeProps>): UserBadge {
    return new UserBadge({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): UserBadgeProps {
    return { ...this.props };
  }
}
