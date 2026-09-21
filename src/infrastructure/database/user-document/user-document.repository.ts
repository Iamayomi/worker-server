import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserDocument as UserDocumentEntity } from "./user-document.entity";
import { UserDocument as DomainUserDocument } from "@/domain/user-document/entities/user-document.entity";
import type { UserDocumentProps } from "@/domain/user-document/interface/user-document.interface";
import type { AdminVerificationListItemData } from "@/domain/user-document/interface/verification.interface";
import { TypeOrmBaseRepository } from "../base";
import { Collections, DocumentType, VerificationStatus } from "@/common";

@Injectable()
export class UserDocumentRepository extends TypeOrmBaseRepository<UserDocumentEntity> {
  constructor(
    @InjectRepository(UserDocumentEntity)
    private readonly documentRepository: Repository<UserDocumentEntity>,
  ) {
    super(documentRepository);
  }

  async findDomainById(id: string): Promise<DomainUserDocument | null> {
    const entity = await this.documentRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async findByUserId(userId: string): Promise<DomainUserDocument | null> {
    const entity = await this.documentRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async createDomain(props: UserDocumentProps): Promise<DomainUserDocument> {
    const entity = this.documentRepository.create({
      user_id: props.user_id,
      verification_status: props.verification_status,
      verification_type: props.verification_type ?? null,
      document_urls: props.document_urls,
      document_types: props.document_types,
      verification_notes: props.verification_notes ?? null,
      submitted_at: props.submitted_at ?? null,
      reviewed_at: props.reviewed_at ?? null,
      reviewed_by: props.reviewed_by ?? null,
    });
    const saved = await this.documentRepository.save(entity);
    return this.toDomain(saved);
  }

  async updateFromPersistence(
    id: string,
    domain: DomainUserDocument,
  ): Promise<DomainUserDocument> {
    await this.documentRepository.update(id, this.toPersistence(domain));
    const entity = await this.documentRepository.findOne({ where: { id } });
    if (!entity) throw new Error("UserDocument not found after update");
    return this.toDomain(entity);
  }

  async findAdminPaginated(input: {
    page: number;
    limit: number;
    status?: VerificationStatus;
  }): Promise<{ items: AdminVerificationListItemData[]; total: number }> {
    const qb = this.documentRepository
      .createQueryBuilder("v")
      .innerJoin("users", "u", "u.id = v.user_id")
      .leftJoin(Collections.TALENT_PROFILES, "tp", "tp.user_id = v.user_id")
      .leftJoin(Collections.CLIENT_PROFILES, "cp", "cp.user_id = v.user_id")
      .leftJoin(Collections.USER_BADGES, "b", "b.user_id = v.user_id")
      .select("v.id", "id")
      .addSelect("v.user_id", "userId")
      .addSelect("u.email", "email")
      .addSelect("u.account_type", "accountType")
      .addSelect(
        "COALESCE(cp.company_name, tp.first_name || ' ' || tp.last_name)",
        "userName",
      )
      .addSelect("v.verification_status", "verificationStatus")
      .addSelect("v.verification_type", "verificationType")
      .addSelect("b.tier", "badgeTier")
      .addSelect("b.status", "badgeStatus")
      .addSelect("b.expires_at", "badgeExpiresAt")
      .addSelect("v.document_urls", "documentUrls")
      .addSelect("v.document_types", "documentTypes")
      .addSelect("v.verification_notes", "notes")
      .addSelect("v.submitted_at", "submittedAt")
      .addSelect("v.reviewed_at", "reviewedAt")
      .addSelect("v.reviewed_by", "reviewedBy")
      .addSelect("v.created_at", "createdAt")
      .orderBy("v.created_at", "DESC");

    if (input.status) {
      qb.andWhere("v.verification_status = :status", { status: input.status });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .offset((input.page - 1) * input.limit)
      .limit(input.limit)
      .getRawMany<{
        id: string;
        userId: string;
        email: string | null;
        accountType: string | null;
        userName: string | null;
        verificationStatus: string;
        verificationType: string | null;
        badgeTier: string | null;
        badgeStatus: string | null;
        badgeExpiresAt: string | null;
        documentUrls: unknown;
        documentTypes: unknown;
        notes: string | null;
        submittedAt: string | null;
        reviewedAt: string | null;
        reviewedBy: string | null;
        createdAt: string;
      }>();

    return {
      total,
      items: rows.map(row => ({
        id: row.id,
        userId: row.userId,
        email: row.email ?? null,
        accountType: row.accountType ?? null,
        userName: row.userName ?? null,
        verificationStatus:
          row.verificationStatus as AdminVerificationListItemData["verificationStatus"],
        verificationType: (row.verificationType ??
          null) as AdminVerificationListItemData["verificationType"],
        badgeTier: (row.badgeTier ??
          "none") as AdminVerificationListItemData["badgeTier"],
        badgeStatus: (row.badgeStatus ??
          "none") as AdminVerificationListItemData["badgeStatus"],
        badgeExpiresAt: row.badgeExpiresAt
          ? new Date(row.badgeExpiresAt).toISOString()
          : null,
        documentUrls: this.normalizeStringArray(row.documentUrls),
        documentTypes: this.normalizeDocumentTypeArray(row.documentTypes),
        notes: row.notes ?? null,
        submittedAt: row.submittedAt
          ? new Date(row.submittedAt).toISOString()
          : null,
        reviewedAt: row.reviewedAt
          ? new Date(row.reviewedAt).toISOString()
          : null,
        reviewedBy: row.reviewedBy ?? null,
        createdAt: new Date(row.createdAt).toISOString(),
      })),
    };
  }

  async countByStatus(): Promise<{
    pending: number;
    verified: number;
    rejected: number;
    unverified: number;
  }> {
    const rows = await this.documentRepository
      .createQueryBuilder("v")
      .select("v.verification_status", "status")
      .addSelect("COUNT(*)::int", "count")
      .groupBy("v.verification_status")
      .getRawMany<{ status: string; count: number }>();

    const counts: {
      pending: number;
      verified: number;
      rejected: number;
      unverified: number;
    } = {
      pending: 0,
      verified: 0,
      rejected: 0,
      unverified: 0,
    };
    for (const row of rows) {
      const key = row.status.toLowerCase() as keyof typeof counts;
      if (key in counts) counts[key] = Number(row.count);
    }
    return counts;
  }

  toDomain(entity: UserDocumentEntity): DomainUserDocument {
    return DomainUserDocument.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      verification_status: entity.verification_status,
      verification_type: entity.verification_type,
      document_urls: entity.document_urls,
      document_types: entity.document_types,
      verification_notes: entity.verification_notes,
      submitted_at: entity.submitted_at,
      reviewed_at: entity.reviewed_at,
      reviewed_by: entity.reviewed_by,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  toPersistence(domain: DomainUserDocument): Partial<UserDocumentEntity> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
      verification_status: props.verification_status,
      verification_type: props.verification_type ?? null,
      document_urls: props.document_urls,
      document_types: props.document_types,
      verification_notes: props.verification_notes ?? null,
      submitted_at: props.submitted_at ?? null,
      reviewed_at: props.reviewed_at ?? null,
      reviewed_by: props.reviewed_by ?? null,
    };
  }

  private normalizeDocumentTypeArray(value: unknown): DocumentType[] {
    if (Array.isArray(value))
      return value.filter(
        (v): v is DocumentType =>
          typeof v === "string" &&
          Object.values(DocumentType).includes(v as DocumentType),
      );
    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed))
          return parsed.filter(
            (v): v is DocumentType =>
              typeof v === "string" &&
              Object.values(DocumentType).includes(v as DocumentType),
          );
      } catch {
        /* not JSON */
      }
    }
    return [];
  }

  private normalizeStringArray(value: unknown): string[] {
    if (Array.isArray(value))
      return value.filter((v): v is string => typeof v === "string");
    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed))
          return parsed.filter((v): v is string => typeof v === "string");
      } catch {
        /* not JSON */
      }
    }
    return [];
  }
}
