import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { FraudSignal } from "./fraud-signal.entity";
import { FraudSignal as DomainFraudSignal } from "@/domain/safety/entities/fraud-signal.entity";
import { FraudSignalData } from "@/domain/safety/interface/fraud.interface";
import { TypeOrmBaseRepository } from "../base";
import { FraudSeverity, FraudSignalStatus, FraudSignalType } from "@/common";

export interface ListFraudSignalsFilters {
  status?: FraudSignalStatus;
  severity?: FraudSeverity;
  signalType?: FraudSignalType;
  userId?: string;
}

@Injectable()
export class FraudSignalRepository extends TypeOrmBaseRepository<FraudSignal> {
  constructor(
    @InjectRepository(FraudSignal)
    private readonly signalRepository: Repository<FraudSignal>,
  ) {
    super(signalRepository);
  }

  async findByIdDomain(id: string): Promise<DomainFraudSignal | null> {
    const entity = await this.signalRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(
    signal: DomainFraudSignal,
  ): Promise<DomainFraudSignal> {
    const created = await this.create(signal.snapshot());
    const entity = await this.signalRepository.save(created);
    return this.toDomain(entity);
  }

  async save(signal: DomainFraudSignal): Promise<DomainFraudSignal> {
    const props = signal.snapshot();
    const entity = await this.signalRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Fraud signal not found");
    Object.assign(entity, this.toPersistence(signal));
    const saved = await this.signalRepository.save(entity);
    return this.toDomain(saved);
  }

  toPersistence(signal: DomainFraudSignal): Partial<FraudSignal> {
    const props = signal.snapshot();
    return {
      user_id: props.user_id,
      signal_type: props.signal_type,
      severity: props.severity,
      status: props.status,
      description: props.description ?? null,
      metadata: props.metadata ?? null,
      ip_address: props.ip_address ?? null,
      device_info: props.device_info ?? null,
      reviewed_by: props.reviewed_by ?? null,
      reviewed_at: props.reviewed_at ?? null,
    };
  }

  async countOpenByUser(userId: string): Promise<number> {
    return this.signalRepository.count({
      where: { user_id: userId, status: FraudSignalStatus.OPEN },
    });
  }

  async findOpenByUserAndType(
    userId: string,
    signalType: FraudSignalType,
  ): Promise<DomainFraudSignal | null> {
    const entity = await this.signalRepository.findOne({
      where: {
        user_id: userId,
        signal_type: signalType,
        status: FraudSignalStatus.OPEN,
      },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async severityCountsByUser(userId: string): Promise<Record<string, number>> {
    const rows = await this.signalRepository
      .createQueryBuilder("s")
      .select("s.severity", "severity")
      .addSelect("COUNT(*)::int", "count")
      .where("s.user_id = :userId", { userId })
      .andWhere("s.status = :status", { status: FraudSignalStatus.OPEN })
      .groupBy("s.severity")
      .getRawMany();

    const counts: Record<string, number> = {};
    for (const row of rows) {
      counts[row.severity] = row.count;
    }
    return counts;
  }

  async listPaginated(
    filters: ListFraudSignalsFilters,
    page: number,
    limit: number,
  ): Promise<{
    signals: FraudSignalData[];
    total: number;
    byStatus: Record<string, number>;
    bySeverity: Record<string, number>;
  }> {
    const qb = this.signalRepository
      .createQueryBuilder("s")
      .leftJoin("users", "u", "u.id = s.user_id")
      .select("s.id", "id")
      .addSelect("s.user_id", "user_id")
      .addSelect("u.email", "user_email")
      .addSelect("s.signal_type", "signal_type")
      .addSelect("s.severity", "severity")
      .addSelect("s.status", "status")
      .addSelect("s.description", "description")
      .addSelect("s.metadata", "metadata")
      .addSelect("s.ip_address", "ip_address")
      .addSelect("s.device_info", "device_info")
      .addSelect("s.reviewed_by", "reviewed_by")
      .addSelect("s.reviewed_at", "reviewed_at")
      .addSelect("s.created_at", "created_at")
      .addSelect("s.updated_at", "updated_at");

    if (filters.status) {
      qb.andWhere("s.status = :status", { status: filters.status });
    }
    if (filters.severity) {
      qb.andWhere("s.severity = :severity", { severity: filters.severity });
    }
    if (filters.signalType) {
      qb.andWhere("s.signal_type = :signalType", {
        signalType: filters.signalType,
      });
    }
    if (filters.userId) {
      qb.andWhere("s.user_id = :userId", { userId: filters.userId });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("s.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    const statusRows = await this.signalRepository
      .createQueryBuilder("s")
      .select("s.status", "status")
      .addSelect("COUNT(*)::int", "count")
      .groupBy("s.status")
      .getRawMany();
    const severityRows = await this.signalRepository
      .createQueryBuilder("s")
      .select("s.severity", "severity")
      .addSelect("COUNT(*)::int", "count")
      .groupBy("s.severity")
      .getRawMany();

    const byStatus: Record<string, number> = {};
    for (const row of statusRows) {
      byStatus[row.status] = row.count;
    }
    const bySeverity: Record<string, number> = {};
    for (const row of severityRows) {
      bySeverity[row.severity] = row.count;
    }

    return { signals: rows as FraudSignalData[], total, byStatus, bySeverity };
  }

  toDomain(entity: FraudSignal): DomainFraudSignal {
    return DomainFraudSignal.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      signal_type: entity.signal_type,
      severity: entity.severity,
      status: entity.status,
      description: entity.description,
      metadata: entity.metadata,
      ip_address: entity.ip_address,
      device_info: entity.device_info,
      reviewed_by: entity.reviewed_by,
      reviewed_at: entity.reviewed_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
