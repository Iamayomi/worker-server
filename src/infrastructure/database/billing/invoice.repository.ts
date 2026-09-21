import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Invoice as InvoiceEntity } from "./invoice.entity";
import { Invoice as DomainInvoice } from "@/domain/billing/entities/invoice.entity";
import { TypeOrmBaseRepository } from "../base";
import { InvoiceStatus } from "@/common";
import type { AdminInvoiceListItemData } from "@/domain/billing/interface/admin-billing.interface";

@Injectable()
export class InvoiceRepository extends TypeOrmBaseRepository<InvoiceEntity> {
  constructor(
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
  ) {
    super(invoiceRepository);
  }

  async findAdminSummary(days: number): Promise<{
    total: number;
    paid: number;
    pending: number;
    failed: number;
    totalRevenue: number;
    revenueByMonth: Array<{ month: string; value: number }>;
  }> {
    const row = await this.invoiceRepository
      .createQueryBuilder("i")
      .select("COUNT(i.id)", "total")
      .addSelect("SUM(CASE WHEN i.status = :paid THEN 1 ELSE 0 END)", "paid")
      .addSelect(
        "SUM(CASE WHEN i.status = :pending THEN 1 ELSE 0 END)",
        "pending",
      )
      .addSelect(
        "SUM(CASE WHEN i.status = :failed THEN 1 ELSE 0 END)",
        "failed",
      )
      .addSelect(
        "COALESCE(SUM(CASE WHEN i.status = :paid THEN i.amount ELSE 0 END), 0)",
        "totalRevenue",
      )
      .setParameters({
        paid: InvoiceStatus.PAID,
        pending: InvoiceStatus.PENDING,
        failed: InvoiceStatus.FAILED,
      })
      .getRawOne();

    const startDate = new Date();
    startDate.setDate(1);
    startDate.setMonth(startDate.getMonth() - (days - 1));

    const byMonth = await this.invoiceRepository
      .createQueryBuilder("i")
      .select("TO_CHAR(DATE_TRUNC('month', i.paid_at), 'YYYY-MM')", "month")
      .addSelect("COALESCE(SUM(i.amount), 0)", "value")
      .where("i.status = :paid", { paid: InvoiceStatus.PAID })
      .andWhere("i.paid_at IS NOT NULL")
      .andWhere("i.paid_at >= :startDate", { startDate })
      .groupBy("1")
      .orderBy("1", "ASC")
      .getRawMany();

    return {
      total: Number(row?.total ?? 0),
      paid: Number(row?.paid ?? 0),
      pending: Number(row?.pending ?? 0),
      failed: Number(row?.failed ?? 0),
      totalRevenue: Number(row?.totalRevenue ?? 0),
      revenueByMonth: byMonth.map(m => ({
        month: m.month,
        value: Number(m.value),
      })),
    };
  }

  async findAdminPaginated(input: {
    page: number;
    limit: number;
    status?: string;
  }): Promise<{ items: AdminInvoiceListItemData[]; total: number }> {
    const qb = this.invoiceRepository
      .createQueryBuilder("i")
      .leftJoin("users", "u", "u.id = i.user_id")
      .select("i.id", "id")
      .addSelect("i.user_id", "userId")
      .addSelect("u.email", "userEmail")
      .addSelect("i.plan", "plan")
      .addSelect("i.amount", "amount")
      .addSelect("i.currency", "currency")
      .addSelect("i.status", "status")
      .addSelect("i.paid_at", "paidAt")
      .addSelect("i.tx_ref", "txRef")
      .addSelect("i.created_at", "createdAt")
      .orderBy("i.created_at", "DESC");

    if (input.status) {
      qb.andWhere("i.status = :status", { status: input.status });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .offset((input.page - 1) * input.limit)
      .limit(input.limit)
      .getRawMany<{
        id: string;
        userId: string;
        userEmail: string | null;
        plan: string;
        amount: string | null;
        currency: string;
        status: string;
        paidAt: string | null;
        txRef: string | null;
        createdAt: string;
      }>();

    return {
      total,
      items: rows.map(row => ({
        id: row.id,
        userId: row.userId,
        userEmail: row.userEmail ?? null,
        plan: row.plan,
        amount: row.amount != null ? Number(row.amount) : null,
        currency: row.currency,
        status: row.status,
        paidAt: row.paidAt ? new Date(row.paidAt) : null,
        txRef: row.txRef ?? null,
        createdAt: new Date(row.createdAt),
      })),
    };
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
