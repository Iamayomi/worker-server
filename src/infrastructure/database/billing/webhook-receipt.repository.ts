import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WebhookReceipt } from "./webhook-receipt.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class WebhookReceiptRepository extends TypeOrmBaseRepository<WebhookReceipt> {
  constructor(
    @InjectRepository(WebhookReceipt)
    private readonly receiptRepo: Repository<WebhookReceipt>,
  ) {
    super(receiptRepo);
  }

  async findByTxRef(txRef: string): Promise<WebhookReceipt | null> {
    return await this.receiptRepo.findOne({ where: { tx_ref: txRef } });
  }

  async findByTransactionId(
    transactionId: string,
  ): Promise<WebhookReceipt | null> {
    return await this.receiptRepo.findOne({
      where: { transaction_id: transactionId },
    });
  }

  /**
   * Lightweight existence check for the webhook idempotency ledger. Projects
   * only the primary key so the large jsonb `payload` column is never read
   * when we only need to know whether a tx_ref has already been processed.
   */
  async existsByTxRef(txRef: string): Promise<boolean> {
    return (await this.receiptRepo.countBy({ tx_ref: txRef })) > 0;
  }

  /**
   * Lightweight existence check keyed on the Flutterwave transaction id.
   */
  async existsByTransactionId(transactionId: string): Promise<boolean> {
    return (
      (await this.receiptRepo.countBy({ transaction_id: transactionId })) > 0
    );
  }
}
