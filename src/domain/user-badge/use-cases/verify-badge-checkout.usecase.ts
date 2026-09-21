import { Injectable } from "@nestjs/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { UserDocumentRepository } from "@/infrastructure/database/user-document/user-document.repository";
import { UserBadgeRepository } from "@/infrastructure/database/user-badge/user-badge.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import type { VerificationData } from "@/domain/user-document/interface/verification.interface";
import { buildVerificationView } from "@/domain/user-document/policies/verification.policy";
import { FinalizeBadgePaymentUseCase } from "./finalize-badge-payment.usecase";

export interface BadgeVerifyData {
  verified: boolean;
  verification: VerificationData;
}

/**
 * VerifyBadgeCheckoutUseCase
 * User-initiated confirmation for the badge Flutterwave redirect flow
 * (`/profile/badge?checkout=success&tx_ref=...`). Verifies
 * server-to-server and delegates the actual grant to
 * FinalizeBadgePaymentUseCase so webhook and poller apply identical rules.
 */
@Injectable()
export class VerifyBadgeCheckoutUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly documentRepo: UserDocumentRepository,
    private readonly badgeRepo: UserBadgeRepository,
    private readonly flutterwaveService: FlutterwaveService,
    private readonly finalizeBadgePayment: FinalizeBadgePaymentUseCase,
  ) {}

  async execute(
    userId: string,
    txRef: string,
  ): Promise<IApiResponse<BadgeVerifyData>> {
    if (!txRef) {
      return ResponseBuilder.error(createBadRequestError("tx_ref is required"));
    }

    const badge = await this.badgeRepo.findByTxRef(txRef);
    if (!badge) {
      return ResponseBuilder.error(
        createNotFoundError("Badge transaction", "tx_ref"),
      );
    }
    if (badge.user_id !== userId) {
      return ResponseBuilder.error(
        createForbiddenError("Transaction does not belong to this user"),
      );
    }

    const payment = await this.flutterwaveService.verifyTransaction(txRef);
    const user = await this.userRepo.findByIdDomain(userId);
    if (!user) {
      return ResponseBuilder.error(createNotFoundError("User", "id"));
    }

    const [document, currentBadge] = await Promise.all([
      this.documentRepo.findByUserId(userId),
      this.badgeRepo.findByUserId(userId),
    ]);
    const view = buildVerificationView(
      document,
      currentBadge,
      user,
      new Date(),
    );

    if (!payment || payment.verified !== true) {
      return ResponseBuilder.success(
        { verified: false, verification: view },
        "Payment not yet confirmed",
      );
    }

    const outcome = await this.finalizeBadgePayment.finalize({
      txRef,
      payment,
    });
    if (!outcome.granted) {
      return ResponseBuilder.success(
        { verified: false, verification: view },
        outcome.reason ?? "Payment could not be confirmed",
      );
    }

    const [updatedDocument, updatedBadge] = await Promise.all([
      this.documentRepo.findByUserId(userId),
      this.badgeRepo.findByUserId(userId),
    ]);
    return ResponseBuilder.success(
      {
        verified: true,
        verification: buildVerificationView(
          updatedDocument,
          updatedBadge,
          user,
          new Date(),
        ),
      },
      "Badge activated",
    );
  }
}
