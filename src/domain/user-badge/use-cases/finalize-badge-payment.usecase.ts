import { Injectable } from "@nestjs/common";
import { UserDocumentRepository } from "@/infrastructure/database/user-document/user-document.repository";
import { UserBadgeRepository } from "@/infrastructure/database/user-badge/user-badge.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { BadgeStatus, BadgeTier, InvoiceStatus } from "@/common";
import { Invoice } from "@/domain/billing/entities/invoice.entity";
import {
  badgePriceNgn,
  badgeInvoicePlan,
} from "@/domain/user-badge/policies/badge.policy";

export interface FinalizeBadgePaymentInput {
  txRef: string;
  payment: {
    verified: boolean;
    transactionId?: number | null;
    amount?: number | null;
    currency?: string | null;
  };
}

export interface FinalizeBadgeOutcome {
  granted: boolean;
  reason?: string;
}

/**
 * FinalizeBadgePaymentUseCase
 * Single source of truth for granting an active badge once a one-time badge
 * checkout clears. Used by the Flutterwave webhook (server-to-server) and by
 * the user-initiated verify endpoint, so both paths apply the same guards
 * and the same idempotency:
 * - payment must verify as successful
 * - the tx_ref must belong to a PENDING badge purchase
 * - the user must still be document-verified
 * - the paid amount must not be below the badge's price
 */
@Injectable()
export class FinalizeBadgePaymentUseCase {
  private readonly logger = new StructuredLogger(
    FinalizeBadgePaymentUseCase.name,
  );

  constructor(
    private readonly documentRepo: UserDocumentRepository,
    private readonly badgeRepo: UserBadgeRepository,
    private readonly invoiceRepo: InvoiceRepository,
  ) {}

  async execute(
    input: FinalizeBadgePaymentInput,
  ): Promise<IApiResponse<FinalizeBadgeOutcome>> {
    const outcome = await this.finalize(input);
    if (!outcome.granted) {
      return ResponseBuilder.error({
        message: "Badge payment could not be confirmed",
        code: "BADGE_PAYMENT_FAILED",
        statusCode: 400,
        validationError: outcome.reason
          ? [{ field: "tx_ref", message: outcome.reason }]
          : undefined,
      });
    }
    return ResponseBuilder.success(outcome, "Badge activated");
  }

  async finalize(
    input: FinalizeBadgePaymentInput,
  ): Promise<FinalizeBadgeOutcome> {
    if (!input.payment.verified) {
      return { granted: false, reason: "payment not verified as successful" };
    }

    const badge = await this.badgeRepo.findByTxRef(input.txRef);
    if (!badge) {
      return { granted: false, reason: "no pending badge for this reference" };
    }

    if (badge.status !== BadgeStatus.PENDING) {
      return { granted: false, reason: "badge is not pending payment" };
    }

    const document = await this.documentRepo.findByUserId(badge.user_id);
    if (!document?.isDocumentVerified()) {
      return { granted: false, reason: "documents no longer verified" };
    }

    const expectedPrice = badgePriceNgn(badge.tier);
    if (
      expectedPrice != null &&
      input.payment.amount != null &&
      input.payment.amount < expectedPrice
    ) {
      this.logger.error("Paid amount below badge price", null, {
        txRef: input.txRef,
        expected: expectedPrice,
        received: input.payment.amount,
      });
      await this.fail(badge);
      return { granted: false, reason: "paid amount below the badge price" };
    }

    const now = new Date();
    const granted = await this.badgeRepo.updateFromPersistence(
      badge.id,
      badge.grant(now),
    );

    await this.markInvoicePaid({
      txRef: badge.tx_ref,
      userId: badge.user_id,
      tier: badge.tier,
      transactionId: input.payment.transactionId,
    });

    this.logger.info("Badge granted", {
      userId: granted.user_id,
      tier: granted.tier,
      expiresAt: granted.expires_at,
    });

    return { granted: true };
  }

  private async markInvoicePaid(input: {
    txRef: string | null;
    userId: string;
    tier: BadgeTier;
    transactionId?: number | null;
  }): Promise<void> {
    const { txRef, userId, tier, transactionId } = input;
    if (!txRef) return;
    let invoice = await this.invoiceRepo.findByTxRef(txRef);
    if (!invoice) {
      invoice = await this.invoiceRepo.createForUser({
        user_id: userId,
        tx_ref: txRef,
        plan: badgeInvoicePlan(tier),
        amount: badgePriceNgn(tier),
        currency: "NGN",
        status: InvoiceStatus.PENDING,
      });
    }
    if (invoice.id && invoice.status !== InvoiceStatus.PAID) {
      await this.invoiceRepo.updateStatus(
        invoice.id,
        invoice.markPaid(String(transactionId ?? "")),
      );
    }
  }

  private async fail(badge: {
    id?: string;
    user_id: string;
    tx_ref: string | null;
    status: BadgeStatus;
  }): Promise<void> {
    if (
      badge.id == null ||
      badge.tx_ref == null ||
      badge.status !== BadgeStatus.PENDING
    ) {
      return;
    }
    const failed = badge as {
      id: string;
      user_id: string;
      tx_ref: string | null;
      status: BadgeStatus;
    };
    const current = await this.badgeRepo.findByUserId(failed.user_id);
    if (!current || current.tx_ref !== failed.tx_ref) return;
    if (!current.id || current.status !== BadgeStatus.PENDING) return;
    await this.badgeRepo.updateFromPersistence(
      current.id,
      current.markFailed(new Date()),
    );

    const invoiceTxRef = current.tx_ref ?? failed.tx_ref;
    if (invoiceTxRef) {
      const invoice = await this.invoiceRepo.findByTxRef(invoiceTxRef);
      if (invoice?.id && invoice.status !== InvoiceStatus.PAID) {
        await this.invoiceRepo.updateStatus(
          invoice.id,
          Invoice.create({
            ...invoice.snapshot(),
            status: InvoiceStatus.FAILED,
          }),
        );
      }
    }
  }
}
