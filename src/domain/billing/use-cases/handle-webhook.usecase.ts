import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { SubscriptionStatus, InvoiceStatus } from "@/common";
import { Subscription } from "../entities/subscription.entity";
import { Invoice } from "../entities/invoice.entity";
import {
  HandleWebhookInput,
  HandleWebhookResult,
} from "../interface/billing.interface";

@Injectable()
export class HandleWebhookUseCase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly flutterwaveService: FlutterwaveService,
  ) {}

  async execute(input: HandleWebhookInput): Promise<HandleWebhookResult> {
    const { payload, signature } = input;

    if (!this.flutterwaveService.validateWebhookSignature(payload, signature)) {
      return { accepted: false, reason: "Invalid signature" };
    }

    const txRef = payload.txRef || payload.tx_ref;
    if (!txRef) {
      return { accepted: false, reason: "Missing transaction reference" };
    }

    // Only handle final "successful" events from Flutterwave.
    const eventStatus = (payload.status || "").toLowerCase();
    if (eventStatus === "successful" || eventStatus === "success") {
      const verification =
        await this.flutterwaveService.verifyTransaction(txRef);
      const paid = verification?.verified === true;
      if (!paid) {
        return { accepted: false, reason: "Transaction not verified as paid" };
      }

      const sub = await this.subscriptionRepo.findByTxRef(txRef);
      if (sub && sub.id) {
        await this.subscriptionRepo.updateFromPersistence(
          sub.id,
          Subscription.create({
            ...sub.snapshot(),
            status: SubscriptionStatus.ACTIVE,
            cancel_at_period_end: false,
          }),
        );
      }

      const invoice = await this.invoiceRepo.findByTxRef(txRef);
      if (invoice && invoice.id) {
        await this.invoiceRepo.updateStatus(
          invoice.id,
          invoice.markPaid(String(verification.transactionId ?? "")),
        );
      }

      return { accepted: true };
    }

    if (eventStatus === "failed" || eventStatus === "cancelled") {
      const invoice = await this.invoiceRepo.findByTxRef(txRef);
      if (invoice && invoice.id) {
        await this.invoiceRepo.updateStatus(
          invoice.id,
          Invoice.create({
            ...invoice.snapshot(),
            status: InvoiceStatus.FAILED,
          }),
        );
      }
      return { accepted: true };
    }

    return { accepted: true };
  }
}
