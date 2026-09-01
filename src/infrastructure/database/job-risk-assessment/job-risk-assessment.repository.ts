import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { JobRiskAssessment } from "./job-risk-assessment.entity";
import { TypeOrmBaseRepository } from "../base";
import { JobRiskAssessment as DomainJobRiskAssessment } from "@/domain/job-risk/entities/job-risk-assessment.entity";
import { JobRiskStatus } from "@/common";
import { JobRiskSignal } from "@/domain/job-risk/interface/job-risk.interface";

@Injectable()
export class JobRiskAssessmentRepository extends TypeOrmBaseRepository<JobRiskAssessment> {
  constructor(
    @InjectRepository(JobRiskAssessment)
    private readonly repo: Repository<JobRiskAssessment>,
  ) {
    super(repo);
  }

  async findByJobIdDomain(
    jobId: string,
  ): Promise<DomainJobRiskAssessment | null> {
    const entity = await this.repo.findOne({ where: { job_id: jobId } });
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(
    domain: DomainJobRiskAssessment,
  ): Promise<DomainJobRiskAssessment> {
    const entity = this.repo.create(this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async saveDomain(
    domain: DomainJobRiskAssessment,
  ): Promise<DomainJobRiskAssessment> {
    const persistence = this.toPersistence(domain);
    const entity = await this.repo.save(persistence);
    return this.toDomain(entity);
  }

  async listFlagged(
    page: number,
    limit: number,
  ): Promise<{ items: DomainJobRiskAssessment[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("jra")
      .leftJoinAndSelect("jra.job", "job")
      .leftJoinAndSelect("jra.client_profile", "cp")
      .where("jra.status IN (:...statuses)", {
        statuses: [JobRiskStatus.REVIEW_REQUIRED, JobRiskStatus.BLOCKED],
      })
      .andWhere("jra.deleted_at IS NULL")
      .orderBy("jra.risk_score", "DESC")
      .addOrderBy("jra.created_at", "DESC");

    const total = await qb.clone().getCount();
    const entities = await qb
      .offset((page - 1) * limit)
      .limit(limit)
      .getMany();

    return { items: entities.map(e => this.toDomain(e)), total };
  }

  async countByStatus(): Promise<Record<string, number>> {
    const rows = await this.repo
      .createQueryBuilder("jra")
      .select("jra.status", "status")
      .addSelect("COUNT(*)", "count")
      .where("jra.deleted_at IS NULL")
      .groupBy("jra.status")
      .getRawMany();
    const result: Record<string, number> = {};
    for (const row of rows) {
      result[row.status] = parseInt(row.count, 10);
    }
    return result;
  }

  async countByRiskLevel(): Promise<Record<string, number>> {
    const rows = await this.repo
      .createQueryBuilder("jra")
      .select("jra.risk_level", "risk_level")
      .addSelect("COUNT(*)", "count")
      .where("jra.deleted_at IS NULL")
      .groupBy("jra.risk_level")
      .getRawMany();
    const result: Record<string, number> = {};
    for (const row of rows) {
      result[row.risk_level] = parseInt(row.count, 10);
    }
    return result;
  }

  async countJobsPostedLast24h(clientProfileId: string): Promise<number> {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return this.repo
      .createQueryBuilder("jra")
      .where("jra.client_profile_id = :clientProfileId", { clientProfileId })
      .andWhere("jra.created_at >= :cutoff", { cutoff })
      .andWhere("jra.deleted_at IS NULL")
      .getCount();
  }

  async findSimilarTitle(
    clientProfileId: string,
    title: string,
    excludeJobId?: string,
  ): Promise<DomainJobRiskAssessment | null> {
    const qb = this.repo
      .createQueryBuilder("jra")
      .innerJoin("jra.job", "job")
      .where("jra.client_profile_id = :clientProfileId", { clientProfileId })
      .andWhere("jra.deleted_at IS NULL");

    if (excludeJobId) {
      qb.andWhere("jra.job_id != :excludeJobId", { excludeJobId });
    }

    const entities = await qb.getMany();
    const normalised = title.toLowerCase().trim();
    for (const entity of entities) {
      const jobTitle = entity.job?.title?.toLowerCase().trim() ?? "";
      if (!jobTitle) continue;
      if (jobTitle === normalised) return this.toDomain(entity);
      if (this.levenshtein(jobTitle, normalised) <= 2) {
        return this.toDomain(entity);
      }
    }
    return null;
  }

  private levenshtein(a: string, b: string): number {
    const m = a.length;
    const n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () =>
      Array(n + 1).fill(0),
    );
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost,
        );
      }
    }
    return dp[m][n];
  }

  toPersistence(domain: DomainJobRiskAssessment): Partial<JobRiskAssessment> {
    const props = domain.snapshot();
    return {
      id: props.id,
      job_id: props.job_id,
      client_profile_id: props.client_profile_id,
      risk_score: props.risk_score,
      risk_level: props.risk_level,
      status: props.status,
      signals: props.signals as unknown as Record<string, unknown>[],
      reviewed_by: props.reviewed_by ?? null,
      reviewed_at: props.reviewed_at ?? null,
      admin_note: props.admin_note ?? null,
    };
  }

  toDomain(entity: JobRiskAssessment): DomainJobRiskAssessment {
    return DomainJobRiskAssessment.fromPersistence({
      id: entity.id,
      job_id: entity.job_id,
      client_profile_id: entity.client_profile_id,
      risk_score: entity.risk_score,
      risk_level: entity.risk_level,
      status: entity.status,
      signals: Array.isArray(entity.signals)
        ? (entity.signals as unknown as JobRiskSignal[])
        : [],
      reviewed_by: entity.reviewed_by ?? null,
      reviewed_at: entity.reviewed_at ?? null,
      admin_note: entity.admin_note ?? null,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
