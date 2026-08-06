import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ContentReportEntity } from "./content-report.entity";
import { ContentReport as DomainContentReport } from "@/domain/safety/entities/content-report.entity";
import { ContentReportData } from "@/domain/safety/interface/content-moderation.interface";
import { TypeOrmBaseRepository } from "../base";
import { ContentType, ModerationStatus } from "@/common";

export interface ListContentReportsFilters {
  status?: ModerationStatus;
  targetType?: ContentType;
  reason?: string;
  reporterEmail?: string;
}

@Injectable()
export class ContentReportRepository extends TypeOrmBaseRepository<ContentReportEntity> {
  constructor(
    @InjectRepository(ContentReportEntity)
    private readonly reportRepository: Repository<ContentReportEntity>,
  ) {
    super(reportRepository);
  }

  async findByIdDomain(id: string): Promise<DomainContentReport | null> {
    const entity = await this.reportRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async findActiveReport(
    reporterId: string,
    targetType: ContentType,
    targetId: string,
  ): Promise<DomainContentReport | null> {
    const entity = await this.reportRepository
      .createQueryBuilder("r")
      .where("r.reporter_id = :reporterId", { reporterId })
      .andWhere("r.target_type = :targetType", { targetType })
      .andWhere("r.target_id = :targetId", { targetId })
      .andWhere("r.status IN (:...statuses)", {
        statuses: [ModerationStatus.PENDING, ModerationStatus.UNDER_REVIEW],
      })
      .getOne();
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(
    report: DomainContentReport,
  ): Promise<DomainContentReport> {
    const created = await this.create(report.snapshot());
    const entity = await this.reportRepository.save(created);
    return this.toDomain(entity);
  }

  async save(report: DomainContentReport): Promise<DomainContentReport> {
    const props = report.snapshot();
    const entity = await this.reportRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Content report not found");
    Object.assign(entity, this.toPersistence(report));
    const saved = await this.reportRepository.save(entity);
    return this.toDomain(saved);
  }

  toPersistence(report: DomainContentReport): Partial<ContentReportEntity> {
    const props = report.snapshot();
    return {
      reporter_id: props.reporter_id,
      target_type: props.target_type,
      target_id: props.target_id,
      reason: props.reason,
      description: props.description ?? null,
      status: props.status,
      action_taken: props.action_taken,
      admin_id: props.admin_id ?? null,
      admin_note: props.admin_note ?? null,
      resolved_at: props.resolved_at ?? null,
    };
  }

  async listPaginated(
    filters: ListContentReportsFilters,
    page: number,
    limit: number,
  ): Promise<{
    reports: ContentReportData[];
    total: number;
    byStatus: Record<string, number>;
  }> {
    const qb = this.reportRepository
      .createQueryBuilder("r")
      .leftJoin("users", "reporter", "reporter.id = r.reporter_id")
      .select("r.id", "id")
      .addSelect("r.reporter_id", "reporter_id")
      .addSelect("reporter.email", "reporter_email")
      .addSelect("r.target_type", "target_type")
      .addSelect("r.target_id", "target_id")
      .addSelect("r.reason", "reason")
      .addSelect("r.description", "description")
      .addSelect("r.status", "status")
      .addSelect("r.action_taken", "action_taken")
      .addSelect("r.admin_id", "admin_id")
      .addSelect("r.admin_note", "admin_note")
      .addSelect("r.resolved_at", "resolved_at")
      .addSelect("r.created_at", "created_at")
      .addSelect("r.updated_at", "updated_at");

    if (filters.status) {
      qb.andWhere("r.status = :status", { status: filters.status });
    }
    if (filters.targetType) {
      qb.andWhere("r.target_type = :targetType", {
        targetType: filters.targetType,
      });
    }
    if (filters.reason) {
      qb.andWhere("r.reason = :reason", { reason: filters.reason });
    }
    if (filters.reporterEmail) {
      qb.andWhere("LOWER(reporter.email) = LOWER(:reporterEmail)", {
        reporterEmail: filters.reporterEmail,
      });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("r.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    const statusRows = await this.reportRepository
      .createQueryBuilder("r")
      .select("r.status", "status")
      .addSelect("COUNT(*)::int", "count")
      .groupBy("r.status")
      .getRawMany();

    const byStatus: Record<string, number> = {};
    for (const row of statusRows) {
      byStatus[row.status] = row.count;
    }

    return { reports: rows as ContentReportData[], total, byStatus };
  }

  toDomain(entity: ContentReportEntity): DomainContentReport {
    return DomainContentReport.fromPersistence({
      id: entity.id,
      reporter_id: entity.reporter_id,
      target_type: entity.target_type,
      target_id: entity.target_id,
      reason: entity.reason,
      description: entity.description,
      status: entity.status,
      action_taken: entity.action_taken,
      admin_id: entity.admin_id,
      admin_note: entity.admin_note,
      resolved_at: entity.resolved_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
