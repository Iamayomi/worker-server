import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AccountType, ReferralStatus } from "@/common";
import { Referral } from "./referral.entity";
import { TypeOrmBaseRepository } from "../base";

export interface ReferredUserRow {
  email: string;
  account_type: AccountType | null;
  status: ReferralStatus;
  created_at: Date;
  commission: string;
}

export interface ReferralAdminRow {
  id: string;
  partner_id: string;
  partner_email: string | null;
  referred_user_id: string | null;
  referred_email: string;
  referred_account_type: AccountType | null;
  status: ReferralStatus;
  commission: string;
  notes: string | null;
  created_at: Date;
}

export interface FindAllReferralsFilters {
  status?: ReferralStatus;
  accountType?: AccountType;
  partnerEmail?: string;
}

@Injectable()
export class ReferralRepository extends TypeOrmBaseRepository<Referral> {
  constructor(
    @InjectRepository(Referral)
    private readonly referralRepository: Repository<Referral>,
  ) {
    super(referralRepository);
  }

  async countByPartner(partnerId: string): Promise<number> {
    return this.referralRepository.count({ where: { partner_id: partnerId } });
  }

  async countActiveByPartner(partnerId: string): Promise<number> {
    return this.referralRepository.count({
      where: { partner_id: partnerId, status: "ACTIVE" as ReferralStatus },
    });
  }

  async sumCommissionByPartner(partnerId: string): Promise<number> {
    const result = await this.referralRepository
      .createQueryBuilder("r")
      .select("COALESCE(SUM(r.commission), 0)", "total")
      .where("r.partner_id = :partnerId", { partnerId })
      .getRawOne();
    return parseFloat(result?.total || "0");
  }

  /**
   * Find a pending referral where the referred user is the given user
   */
  async findPendingByReferredUserId(
    referredUserId: string,
  ): Promise<Referral | null> {
    return this.referralRepository.findOne({
      where: {
        referred_user_id: referredUserId,
        status: ReferralStatus.PENDING,
      },
    });
  }

  async findByReferredUserId(referredUserId: string): Promise<Referral | null> {
    return this.referralRepository.findOne({
      where: { referred_user_id: referredUserId },
      order: { created_at: "DESC" },
    });
  }

  /**
   * Find an existing referral by referred email
   */
  async findByReferredEmail(referredEmail: string): Promise<Referral | null> {
    return this.referralRepository.findOne({
      where: { referred_email: referredEmail },
    });
  }

  /**
   * Count referrals grouped by status across all partners
   */
  async countAllGroupedByStatus(): Promise<Record<ReferralStatus, number>> {
    const rows = await this.referralRepository
      .createQueryBuilder("r")
      .select("r.status", "status")
      .addSelect("COUNT(*)", "count")
      .groupBy("r.status")
      .getRawMany();

    const counts: Record<string, number> = {
      [ReferralStatus.PENDING]: 0,
      [ReferralStatus.ACTIVE]: 0,
      [ReferralStatus.COMPLETED]: 0,
      [ReferralStatus.CANCELLED]: 0,
    };
    for (const row of rows) {
      counts[row.status] = parseInt(row.count, 10);
    }
    return counts;
  }

  /**
   * Count referrals by partner grouped by status
   */
  async countGroupedByStatus(
    partnerId: string,
  ): Promise<Record<ReferralStatus, number>> {
    const rows = await this.referralRepository
      .createQueryBuilder("r")
      .select("r.status", "status")
      .addSelect("COUNT(*)", "count")
      .where("r.partner_id = :partnerId", { partnerId })
      .groupBy("r.status")
      .getRawMany();

    const counts: Record<string, number> = {
      [ReferralStatus.PENDING]: 0,
      [ReferralStatus.ACTIVE]: 0,
      [ReferralStatus.COMPLETED]: 0,
      [ReferralStatus.CANCELLED]: 0,
    };
    for (const row of rows) {
      counts[row.status] = parseInt(row.count, 10);
    }
    return counts;
  }

  /**
   * List referred users for a partner, joined with the referred user's account type
   */
  async listByPartner(partnerId: string): Promise<ReferredUserRow[]> {
    return this.referralRepository
      .createQueryBuilder("r")
      .leftJoin("users", "u", "u.id = r.referred_user_id")
      .select("r.referred_email", "email")
      .addSelect("u.account_type", "account_type")
      .addSelect("r.status", "status")
      .addSelect("r.commission", "commission")
      .addSelect("r.created_at", "created_at")
      .where("r.partner_id = :partnerId", { partnerId })
      .orderBy("r.created_at", "DESC")
      .getRawMany<ReferredUserRow>();
  }

  /**
   * Count referrals per day for a partner over the last `days` days
   */
  async countByDay(
    partnerId: string,
    days = 30,
  ): Promise<{ date: string; count: number }[]> {
    const since = new Date();
    since.setDate(since.getDate() - (days - 1));
    since.setHours(0, 0, 0, 0);

    const rows = await this.referralRepository
      .createQueryBuilder("r")
      .select("TO_CHAR(r.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)", "count")
      .where("r.partner_id = :partnerId", { partnerId })
      .andWhere("r.created_at >= :since", { since })
      .groupBy("TO_CHAR(r.created_at, 'YYYY-MM-DD')")
      .orderBy("date", "ASC")
      .getRawMany();

    return rows.map(row => ({
      date: row.date,
      count: parseInt(row.count, 10),
    }));
  }

  /**
   * Paginate all referrals joined with partner and referred user info
   */
  async findAllPaginated(
    filters: FindAllReferralsFilters,
    page: number,
    limit: number,
  ): Promise<{ referrals: ReferralAdminRow[]; total: number }> {
    const qb = this.referralRepository
      .createQueryBuilder("r")
      .leftJoin("users", "p", "p.id = r.partner_id")
      .leftJoin("users", "u", "u.id = r.referred_user_id")
      .select("r.id", "id")
      .addSelect("r.partner_id", "partner_id")
      .addSelect("p.email", "partner_email")
      .addSelect("r.referred_user_id", "referred_user_id")
      .addSelect("r.referred_email", "referred_email")
      .addSelect("u.account_type", "referred_account_type")
      .addSelect("r.status", "status")
      .addSelect("r.commission", "commission")
      .addSelect("r.notes", "notes")
      .addSelect("r.created_at", "created_at");

    if (filters.status) {
      qb.andWhere("r.status = :status", { status: filters.status });
    }
    if (filters.accountType) {
      qb.andWhere("u.account_type = :accountType", {
        accountType: filters.accountType,
      });
    }
    if (filters.partnerEmail) {
      qb.andWhere("p.email ILIKE :partnerEmail", {
        partnerEmail: `%${filters.partnerEmail}%`,
      });
    }

    const total = await qb.clone().getCount();
    const referrals = await qb
      .clone()
      .orderBy("r.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany<ReferralAdminRow>();

    return { referrals, total };
  }
}
