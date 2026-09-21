import { Injectable } from "@nestjs/common";
import { UserBadgeRepository } from "@/infrastructure/database/user-badge/user-badge.repository";
import { BadgeStatus } from "@/common";

/**
 * FailBadgePaymentUseCase
 * Webhook hook for cancelled/failed badge checkouts. Clears a PENDING badge
 * payment so the user is never wedged in a pending state without a real
 * charge. If a renewal attempt fails while an older badge is still active,
 * the active badge is preserved.
 */
@Injectable()
export class FailBadgePaymentUseCase {
  constructor(private readonly badgeRepo: UserBadgeRepository) {}

  async execute(txRef: string): Promise<void> {
    const badge = await this.badgeRepo.findByTxRef(txRef);
    if (!badge || !badge.id || badge.status !== BadgeStatus.PENDING) {
      return;
    }
    await this.badgeRepo.updateFromPersistence(
      badge.id,
      badge.markFailed(new Date()),
    );
  }
}
