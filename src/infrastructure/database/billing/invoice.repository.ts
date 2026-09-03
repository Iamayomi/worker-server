import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Invoice as InvoiceEntity } from "./invoice.entity";
import { Invoice as DomainInvoice } from "@/domain/billing/entities/invoice.entity";
import { TypeOrmBaseRepository } from "../base";
import { InvoiceStatus } from "@/common";

@Injectable()
export class InvoiceRepository extends TypeOrmBaseRepository<InvoiceEntity> {
  constructor(
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
  ) {
    super(invoiceRepository);
  }

  async findByUserIdPaginated(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ invoices: DomainInvoice[]; total: number }> {
    const [entities, total] = await this.invoiceRepository.findAndCount({
      where: { user_id: userId },
      order: { created_at: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { invoices: entities.map(e => this.toDomain(e)), total };
  }

  async findByTxRef(txRef: string): Promise<DomainInvoice | null> {
    const entity = await this.invoiceRepository.findOne({
      where: { tx_ref: txRef },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async createForUser(input: {
    user_id: string;
    subscription_id?: string | null;
    tx_ref?: string | null;
    plan: string;
    amount: number | null;
    currency: string;
    status?: InvoiceStatus;
  }): Promise<DomainInvoice> {
    const entity = await this.invoiceRepository.save(
      this.invoiceRepository.create({
        user_id: input.user_id,
        subscription_id: input.subscription_id ?? null,
        tx_ref: input.tx_ref ?? null,
        plan: input.plan,
        amount: input.amount,
        currency: input.currency,
        status: input.status ?? InvoiceStatus.PENDING,
      }),
    );
    return this.toDomain(entity);
  }

  async updateStatus(
    id: string,
    domain: DomainInvoice,
  ): Promise<DomainInvoice> {
    await this.invoiceRepository.update(id, {
      status: domain.status,
      flw_transaction_id: domain.snapshot().flw_transaction_id ?? null,
      paid_at: domain.snapshot().paid_at ?? null,
    });
    const entity = await this.invoiceRepository.findOne({ where: { id } });
    if (!entity) throw new Error("Invoice not found after update");
    return this.toDomain(entity);
  }

  toDomain(entity: InvoiceEntity): DomainInvoice {
    return DomainInvoice.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      subscription_id: entity.subscription_id,
      tx_ref: entity.tx_ref,
      flw_transaction_id: entity.flw_transaction_id,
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
