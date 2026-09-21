import { Injectable } from "@nestjs/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { UserDocumentRepository } from "@/infrastructure/database/user-document/user-document.repository";
import { UserBadgeRepository } from "@/infrastructure/database/user-badge/user-badge.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { BadgeTier, InvoiceStatus, VerificationStatus } from "@/common";
import type { PurchaseBadgeData } from "@/domain/user-badge/interface/badge.interface";
import {
  resolveBadgeTier,
  badgePriceNgn,
  badgeInvoicePlan,
} from "@/domain/user-badge/policies/badge.policy";
import { emptyUserBadge } from "@/domain/user-badge/entities/factory";

/**
 * PurchaseBadgeUseCase
 * Paid display layer on top of document verification. Strictly gated on an
 * approved document record (`verified`); a failed/rejected verification blocks
 * purchase entirely. Lazily creates the user_badges row at first purchase and
 * opens a one-time Flutterwave checkout; the badge is granted by the webhook
 * or the user-initiated verify endpoint once payment is confirmed.
 */
@Injectable()
export class PurchaseBadgeUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly documentRepo: UserDocumentRepository,
    private readonly badgeRepo: UserBadgeRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly flutterwaveService: FlutterwaveService,
  ) {}

  async execute(userId: string): Promise<IApiResponse<PurchaseBadgeData>> {
    const user = await this.userRepo.findByIdDomain(userId);
    if (!user) {
      return ResponseBuilder.error(createNotFoundError("User", "id"));
    }

    const tier = resolveBadgeTier(user.account_type);
    if (tier === BadgeTier.NONE) {
      return ResponseBuilder.error(
        createForbiddenError(
          "Badge purchase is only available to talent and client accounts",
        ),
      );
    }

    const document = await this.documentRepo.findByUserId(userId);
    if (
      !document ||
      document.verification_status !== VerificationStatus.VERIFIED
    ) {
      return ResponseBuilder.error(
        createPaymentRequiredError(
          "Document verification required before purchasing the Verified badge",
          "verification",
        ),
      );
    }

    const price = badgePriceNgn(tier);
    if (price == null) {
      return ResponseBuilder.error(
        createForbiddenError("Badge is not available for this account"),
      );
    }

    const checkout = await this.flutterwaveService.initiateBadgePayment({
      userId,
      email: user.email,
      tier,
      amount: price,
    });

    await this.invoiceRepo.createForUser({
      user_id: userId,
      tx_ref: checkout.txRef,
      plan: badgeInvoicePlan(tier),
      amount: price,
      currency: "NGN",
      status: InvoiceStatus.PENDING,
    });

    // Re-initiation always opens a fresh checkout; any earlier abandoned
    // pending ref is overwritten so a lost backlog cannot wedge the user.
    let badge = await this.badgeRepo.findByUserId(userId);
    const prepared = (badge ?? emptyUserBadge(userId)).beginPurchase(
      tier,
      checkout.txRef,
    );
    badge =
      badge?.id != null
        ? await this.badgeRepo.updateFromPersistence(badge.id, prepared)
        : await this.badgeRepo.createDomain(prepared.snapshot());

    return ResponseBuilder.success(
      {
        checkoutUrl: checkout.checkoutUrl,
        txRef: checkout.txRef,
        tier,
        priceNgn: price,
      },
      "Checkout created; complete payment to activate your badge",
    );
  }
}
