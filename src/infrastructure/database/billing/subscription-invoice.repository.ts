import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { SubscriptionInvoice } from "./subscription-invoice.entity";
import { TypeOrmBaseRepository } from "../base";
import { SubscriptionInvoice as DomainInvoice } from "@/domain/billing/entities/subscription-invoice.entity";
import { SubscriptionInvoiceStatus } from "@/common";

@Injectable()
export class SubscriptionInvoiceRepository extends TypeOrmBaseRepository<SubscriptionInvoice> {
  constructor(
    @InjectRepository(SubscriptionInvoice)
    private readonly invoiceRepo: Repository<SubscriptionInvoice>,
  ) {
    super(invoiceRepo);
  }

  async findByTxRef(txRef: string): Promise<DomainInvoice | null> {
    const entity = await this.invoiceRepo.findOne({
      where: { tx_ref: txRef },
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Lightweight idempotency check that projects only the primary key rather
   * than hydrating the full invoice row.
   */
  async existsByTxRef(txRef: string): Promise<boolean> {
    return (await this.invoiceRepo.countBy({ tx_ref: txRef })) > 0;
  }

  async findByTransactionId(
    transactionId: string,
  ): Promise<DomainInvoice | null> {
    const entity = await this.invoiceRepo.findOne({
      where: { transaction_id: transactionId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByUserId(
    userId: string,
    options?: { page?: number; limit?: number },
  ): Promise<{ invoices: DomainInvoice[]; total: number }> {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 50;
    const skip = (page - 1) * limit;

    const [entities, total] = await this.invoiceRepo.findAndCount({
      where: { user_id: userId },
      order: { created_at: "DESC" },
      take: limit,
      skip,
    });
    return { invoices: entities.map(e => this.toDomain(e)), total };
  }

  toPersistence(domain: DomainInvoice): Partial<SubscriptionInvoice> {
    const p = domain.snapshot();
    return {
      user_id: p.user_id,
      tx_ref: p.tx_ref ?? null,
      transaction_id: p.transaction_id ?? null,
      plan: p.plan ?? "free",
      amount: p.amount ?? null,
      currency: p.currency ?? "NGN",
      status: (p.status ??
        SubscriptionInvoiceStatus.SUCCESS) as SubscriptionInvoiceStatus,
      paid_at: p.paid_at ?? null,
    };
  }

  toDomain(entity: SubscriptionInvoice): DomainInvoice {
    return DomainInvoice.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      tx_ref: entity.tx_ref,
      transaction_id: entity.transaction_id,
      plan: entity.plan,
      amount: entity.amount,
      currency: entity.currency,
      status: entity.status,
      paid_at: entity.paid_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
