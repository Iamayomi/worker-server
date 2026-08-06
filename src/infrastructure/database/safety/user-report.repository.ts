import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserReportEntity } from "./user-report.entity";
import { UserReport as DomainReport } from "@/domain/safety/entities/user-report.entity";
import { ReportData } from "@/domain/safety/interface/safety.interface";
import { TypeOrmBaseRepository } from "../base";
import { ReportAction, ReportReason, ReportStatus } from "@/common";

export interface ListReportsFilters {
  status?: ReportStatus;
  reason?: ReportReason;
  action?: ReportAction;
  reportedEmail?: string;
  reporterEmail?: string;
}

@Injectable()
export class UserReportRepository extends TypeOrmBaseRepository<UserReportEntity> {
  constructor(
    @InjectRepository(UserReportEntity)
    private readonly reportRepository: Repository<UserReportEntity>,
  ) {
    super(reportRepository);
  }

  async findByIdDomain(id: string): Promise<DomainReport | null> {
    const entity = await this.reportRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Find an unresolved report between the same reporter and reported user.
   */
  async findActiveReport(
    reporterId: string,
    reportedId: string,
  ): Promise<DomainReport | null> {
    const entity = await this.reportRepository
      .createQueryBuilder("r")
      .where("r.reporter_id = :reporterId", { reporterId })
      .andWhere("r.reported_id = :reportedId", { reportedId })
      .andWhere("r.status IN (:...statuses)", {
        statuses: [ReportStatus.PENDING, ReportStatus.UNDER_REVIEW],
      })
      .getOne();
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(report: DomainReport): Promise<DomainReport> {
    const created = await this.create(report.snapshot());
    const entity = await this.reportRepository.save(created);
    return this.toDomain(entity);
  }

  async save(report: DomainReport): Promise<DomainReport> {
    const props = report.snapshot();
    const entity = await this.reportRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Report not found");
    Object.assign(entity, this.toPersistence(report));
    const saved = await this.reportRepository.save(entity);
    return this.toDomain(saved);
  }

  toPersistence(report: DomainReport): Partial<UserReportEntity> {
    const props = report.snapshot();
    return {
      reporter_id: props.reporter_id,
      reported_id: props.reported_id,
      reason: props.reason,
      description: props.description ?? null,
      status: props.status,
      action_taken: props.action_taken,
      admin_id: props.admin_id ?? null,
      admin_note: props.admin_note ?? null,
      resolved_at: props.resolved_at ?? null,
    };
  }

  /**
   * Paginated report list with reporter/reported emails and status stats.
   */
  async listReportsPaginated(
    filters: ListReportsFilters,
    page: number,
    limit: number,
  ): Promise<{
    reports: ReportData[];
    total: number;
    byStatus: Record<string, number>;
  }> {
    const qb = this.reportRepository
      .createQueryBuilder("r")
      .leftJoin("users", "reporter", "reporter.id = r.reporter_id")
      .leftJoin("users", "reported", "reported.id = r.reported_id")
      .select("r.id", "id")
      .addSelect("r.reporter_id", "reporter_id")
      .addSelect("reporter.email", "reporter_email")
      .addSelect("r.reported_id", "reported_id")
      .addSelect("reported.email", "reported_email")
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
    if (filters.reason) {
      qb.andWhere("r.reason = :reason", { reason: filters.reason });
    }
    if (filters.action) {
      qb.andWhere("r.action_taken = :action", { action: filters.action });
    }
    if (filters.reporterEmail) {
      qb.andWhere("LOWER(reporter.email) = LOWER(:reporterEmail)", {
        reporterEmail: filters.reporterEmail,
      });
    }
    if (filters.reportedEmail) {
      qb.andWhere("LOWER(reported.email) = LOWER(:reportedEmail)", {
        reportedEmail: filters.reportedEmail,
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

    return { reports: rows as ReportData[], total, byStatus };
  }

  toDomain(entity: UserReportEntity): DomainReport {
    return DomainReport.fromPersistence({
      id: entity.id,
      reporter_id: entity.reporter_id,
      reported_id: entity.reported_id,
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
