/**
 * =====================================================================================================
 * USER REPOSITORY - DATA ACCESS LAYER FOR USERS
 * =====================================================================================================
 *
 * @fileoverview Repository for User entity with user-specific operations
 * @author Wokka Development Team
 * @version 1.0.0
 * @since 2025
 *
 * DESCRIPTION:
 * Extends base repository with user-specific queries for user management,
 * authentication, and profile operations.
 *
 * FEATURES:
 * - User authentication lookups
 * - Email existence checks
 * - User status management
 * - Profile operations
 *
 * =====================================================================================================
 */

import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, MoreThanOrEqual, In } from "typeorm";
import { User } from "./user.entity";
import { User as DomainUser } from "@/domain/user/entities/user.entity";
import {
  UpdateUserData,
  UserListItem,
  UserData,
} from "@/domain/user/interface/user.interface";
import { TypeOrmBaseRepository } from "../base";
import { UserStatus, UserRole, AccountType, Collections } from "@/common";
import { ReferralUtil } from "@/common/utils/referral.util";

@Injectable()
export class UserRepository extends TypeOrmBaseRepository<User> {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly referralUtil: ReferralUtil,
  ) {
    super(userRepository);
  }

  /**
   * Find user by ID and return domain entity
   */
  async findByIdDomain(id: string): Promise<DomainUser | null> {
    const entity = await this.userRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Find multiple users by ID and return domain entities
   */
  async findByIdsDomain(ids: string[]): Promise<DomainUser[]> {
    if (ids.length === 0) return [];
    const entities = await this.userRepository.find({
      where: { id: In(ids) },
    });
    return entities.map(entity => this.toDomain(entity));
  }

  /**
   * Find user by email and return domain entity
   */
  async findByEmail(email: string): Promise<DomainUser | null> {
    const entity = await this.userRepository.findOne({ where: { email } });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Search active users by email (case-insensitive substring match).
   * Used by admins to find anyone by email for direct messaging.
   */
  async searchByEmail(
    query: string,
    limit: number,
    excludeUserId?: string,
  ): Promise<DomainUser[]> {
    const qb = this.userRepository
      .createQueryBuilder("u")
      .where("u.email ILIKE :query", { query: `%${query}%` })
      .andWhere("u.status = :status", { status: UserStatus.ACTIVE })
      .orderBy("u.created_at", "DESC");

    if (excludeUserId) {
      qb.andWhere("u.id != :excludeUserId", { excludeUserId });
    }

    const entities = await qb.take(Math.max(1, limit)).getMany();
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Find user by referral code and return domain entity
   */
  async findByReferralCode(code: string): Promise<DomainUser | null> {
    const entity = await this.userRepository.findOne({
      where: { referral_code: code },
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Users opted into the weekly analytics summary email. Only users with a
   * non-suspended status are eligible.
   */
  async findByAnalyticsOptIn(): Promise<Array<{ id: string; email: string }>> {
    const entities = await this.userRepository.find({
      where: { analytics_email_opt_in: true, status: UserStatus.ACTIVE },
      select: { id: true, email: true, analytics_email_opt_in: true },
    });
    return entities.map(entity => ({
      id: entity.id,
      email: entity.email,
    }));
  }

  /**
   * Check if a referral code is already in use
   */
  async existsByReferralCode(code: string): Promise<boolean> {
    return this.userRepository.exists({ where: { referral_code: code } });
  }

  /**
   * Generate a unique referral code for a user
   */
  async generateUniqueReferralCode(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = this.referralUtil.generateCode();
      if (!(await this.existsByReferralCode(code))) {
        return code;
      }
    }
    throw new Error("Unable to generate a unique referral code");
  }

  /**
   * Update user and return domain entity
   */
  async updateDomain(id: string, input: UpdateUserData): Promise<DomainUser> {
    await this.userRepository.update(id, input);
    const entity = await this.userRepository.findOne({ where: { id } });
    if (!entity) throw new Error("User not found after update");
    return this.toDomain(entity);
  }

  /**
   * Save domain user entity
   */
  toPersistence(domain: DomainUser): Partial<User> {
    const props = domain.snapshot();
    return {
      email: props.email,
      password_hash: props.password_hash,
      account_type: props.account_type,
      roles: props.roles,
      email_verified: props.email_verified,
      phone_verified: props.phone_verified,
      status: props.status,
      temp_password: props.temp_password,
      terms_accepted: props.terms_accepted,
      invited_by: props.invited_by,
      invited_at: props.invited_at,
      last_login_at: props.last_login_at,
      referral_code: props.referral_code,
      analytics_email_opt_in: props.analytics_email_opt_in ?? false,
      avatar_url: props.avatar_url,
    };
  }

  async save(user: DomainUser): Promise<DomainUser> {
    const props = user.snapshot();
    const entity = await this.userRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("User not found");
    Object.assign(entity, this.toPersistence(user));
    const saved = await this.userRepository.save(entity);
    return this.toDomain(saved);
  }

  /**
   * Delete user by ID (soft delete)
   */
  async deleteDomain(id: string): Promise<void> {
    await this.userRepository.softDelete(id);
  }

  /**
   * Permanently delete a user by ID (hard delete). Related rows are removed
   * or nulled according to their FK ON DELETE rules.
   */
  async hardDeleteDomain(id: string): Promise<void> {
    await this.userRepository.delete({ id });
  }

  /**
   * Restore a soft-deleted user by clearing deleted_at.
   */
  async restoreDomain(id: string): Promise<void> {
    await this.userRepository.restore({ id });
  }

  /**
   * Find a user by ID including soft-deleted rows.
   */
  async findByIdDomainWithDeleted(id: string): Promise<DomainUser | null> {
    const entity = await this.userRepository.findOne({
      where: { id },
      withDeleted: true,
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Check if email exists
   */
  async existsByEmail(email: string): Promise<boolean> {
    return this.userRepository.exists({ where: { email } });
  }

  /**
   * Find all users invited by a specific user
   */
  async findByInviterId(
    inviterId: string,
    page: number,
    limit: number,
  ): Promise<{ users: DomainUser[]; total: number }> {
    const [entities, total] = await this.userRepository.findAndCount({
      where: { invited_by: inviterId },
      order: { created_at: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { users: entities.map(e => this.toDomain(e)), total };
  }

  /**
   * Check if username exists
   */
  async existsByUsername(username: string): Promise<boolean> {
    return this.userRepository.exists({ where: { username } as any });
  }

  /**
   * Find active users
   */
  async findActiveUsers(): Promise<DomainUser[]> {
    const entities = await this.userRepository.find({
      where: { status: UserStatus.ACTIVE },
      order: { created_at: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Find users by status
   */
  async findByStatus(status: UserStatus): Promise<DomainUser[]> {
    const entities = await this.userRepository.find({
      where: { status },
      order: { created_at: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Update user status
   */
  async updateStatus(
    id: string,
    status: UserStatus,
  ): Promise<DomainUser | null> {
    await this.userRepository.update(id, { status });
    const entity = await this.userRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Update last login timestamp
   */
  async updateLastLogin(id: string): Promise<void> {
    await this.userRepository.update(id, { last_login_at: new Date() });
  }

  /**
   * Find users by account type
   */
  async findByAccountType(accountType: AccountType): Promise<DomainUser[]> {
    const entities = await this.userRepository.find({
      where: { account_type: accountType },
      order: { created_at: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Count users by account type. A cheap COUNT(*) compared to hydrating every
   * matching row (used by the admin dashboard for total_talents/total_clients).
   */
  async countByAccountType(accountType: AccountType): Promise<number> {
    return this.userRepository.countBy({ account_type: accountType });
  }

  /**
   * Find invited users
   */
  async findInvitedUsers(invitedBy: string): Promise<DomainUser[]> {
    const entities = await this.userRepository.find({
      where: { invited_by: invitedBy },
      order: { created_at: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Get user statistics
   */
  async getUserStatistics(accountType?: AccountType): Promise<{
    totalUsers: number;
    activeUsers: number;
    pendingUsers: number;
    suspendedUsers: number;
  }> {
    const where = accountType ? { account_type: accountType } : {};
    const totalUsers = await this.count(where);
    const activeUsers = await this.count({
      ...where,
      status: UserStatus.ACTIVE,
    });
    const pendingUsers = await this.count({
      ...where,
      status: UserStatus.PENDING_VERIFICATION,
    });
    const suspendedUsers = await this.count({
      ...where,
      status: UserStatus.SUSPENDED,
    });

    return { totalUsers, activeUsers, pendingUsers, suspendedUsers };
  }

  /**
   * Find users with pagination, returning UserListItem[]
   */
  async findAllPaginated(
    filters: {
      email?: string;
      status?: string;
      accountType?: string;
      includeDeleted?: boolean;
    },
    page: number,
    limit: number,
  ): Promise<{ users: UserListItem[]; total: number }> {
    const qb = this.userRepository
      .createQueryBuilder("u")
      .select("u.id", "id")
      .addSelect("u.email", "email")
      .addSelect("u.status", "status")
      .addSelect("u.roles", "roles")
      .addSelect("u.email_verified", "email_verified")
      .addSelect("u.deleted_at", "deleted_at")
      .addSelect("u.created_at", "created_at")
      .leftJoin(Collections.CLIENT_PROFILES, "cp", "cp.user_id = u.id")
      .addSelect("cp.verification_status", "verification_status");

    if (filters.includeDeleted) {
      qb.withDeleted();
    }

    if (filters.email) {
      qb.andWhere("u.email = :email", { email: filters.email });
    }
    if (filters.status) {
      qb.andWhere("u.status = :status", { status: filters.status });
    }
    if (filters.accountType) {
      qb.andWhere("u.account_type = :accountType", {
        accountType: filters.accountType,
      });
    }

    const total = await qb.clone().getCount();
    const users = await qb
      .clone()
      .orderBy("u.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      users: users.map(row => ({
        ...row,
        roles: this.normalizeRoles(row.roles),
      })),
      total,
    };
  }

  /**
   * Find invitees by inviter id, returning UserData[]
   */
  async findInviteesByInviterId(
    inviterId: string,
    page: number,
    limit: number,
  ): Promise<{ invitees: UserData[]; total: number }> {
    const total = await this.userRepository.count({
      where: { invited_by: inviterId },
    });
    const invitees = await this.userRepository
      .createQueryBuilder("u")
      .select("u.id", "id")
      .addSelect("u.email", "email")
      .addSelect("u.account_type", "accountType")
      .addSelect("u.roles", "roles")
      .addSelect("u.email_verified", "emailVerified")
      .addSelect("u.phone_verified", "phoneVerified")
      .addSelect("u.status", "status")
      .addSelect("u.temp_password", "tempPassword")
      .addSelect("u.terms_accepted", "termsAccepted")
      .addSelect("u.invited_by", "invitedBy")
      .addSelect("u.invited_at", "invitedAt")
      .addSelect("u.last_login_at", "lastLoginAt")
      .addSelect("u.created_at", "createdAt")
      .addSelect("u.updated_at", "updatedAt")
      .where("u.invited_by = :inviterId", { inviterId })
      .orderBy("u.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return { invitees, total };
  }

  /**
   * Paginate every invited user across the platform, optionally filtered by
   * account type, status or the inviter's email.
   */
  async findAllInvitesPaginated(
    filters: {
      accountType?: AccountType;
      status?: UserStatus;
      invitedByEmail?: string;
    },
    page: number,
    limit: number,
  ): Promise<{ invitees: UserData[]; total: number }> {
    const qb = this.userRepository
      .createQueryBuilder("u")
      .where("u.invited_by IS NOT NULL")
      .leftJoin("users", "inviter", "inviter.id = u.invited_by");

    if (filters.accountType) {
      qb.andWhere("u.account_type = :accountType", {
        accountType: filters.accountType,
      });
    }
    if (filters.status) {
      qb.andWhere("u.status = :status", { status: filters.status });
    }
    if (filters.invitedByEmail) {
      qb.andWhere("LOWER(inviter.email) = LOWER(:invitedByEmail)", {
        invitedByEmail: filters.invitedByEmail,
      });
    }

    const total = await qb.clone().getCount();
    const invitees = await qb
      .select("u.id", "id")
      .addSelect("u.email", "email")
      .addSelect("u.account_type", "accountType")
      .addSelect("u.roles", "roles")
      .addSelect("u.email_verified", "emailVerified")
      .addSelect("u.phone_verified", "phoneVerified")
      .addSelect("u.status", "status")
      .addSelect("u.temp_password", "tempPassword")
      .addSelect("u.terms_accepted", "termsAccepted")
      .addSelect("u.invited_by", "invitedBy")
      .addSelect("inviter.email", "invitedByEmail")
      .addSelect("u.invited_at", "invitedAt")
      .addSelect("u.last_login_at", "lastLoginAt")
      .addSelect("u.created_at", "createdAt")
      .addSelect("u.updated_at", "updatedAt")
      .orderBy("u.invited_at", "DESC")
      .addOrderBy("u.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return { invitees, total };
  }

  /**
   * Aggregate all invites across the platform by status and account type
   */
  async countAllInvitesStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byAccountType: Record<string, number>;
  }> {
    const rows = await this.userRepository
      .createQueryBuilder("u")
      .select("u.status", "status")
      .addSelect("u.account_type", "accountType")
      .addSelect("COUNT(*)::int", "count")
      .where("u.invited_by IS NOT NULL")
      .groupBy("u.status")
      .addGroupBy("u.account_type")
      .getRawMany();

    const byStatus: Record<string, number> = {};
    const byAccountType: Record<string, number> = {};
    let total = 0;
    for (const row of rows) {
      total += row.count;
      byStatus[row.status] = (byStatus[row.status] ?? 0) + row.count;
      byAccountType[row.accountType] =
        (byAccountType[row.accountType] ?? 0) + row.count;
    }
    return { total, byStatus, byAccountType };
  }

  /**
   * Check if user has any of the given roles
   */
  async hasAnyRole(id: string, allowedRoles: UserRole[]): Promise<boolean> {
    const count = await this.userRepository
      .createQueryBuilder("user")
      .where("user.id = :id", { id })
      .andWhere("user.roles && :roles::varchar[]", { roles: allowedRoles })
      .getCount();
    return count > 0;
  }

  /**
   * Count users invited by a specific user who hold any of the given roles.
   * Used to enforce recruiter-seat quotas per plan tier.
   */
  async countRecruiterSeatsByInviter(
    inviterId: string,
    roles: UserRole[],
  ): Promise<number> {
    return this.userRepository
      .createQueryBuilder("u")
      .where("u.invited_by = :inviterId", { inviterId })
      .andWhere("u.roles && :roles::varchar[]", { roles })
      .getCount();
  }

  /**
   * Count users created since a given date
   */
  async countCreatedSince(
    date: Date,
    accountType?: AccountType,
  ): Promise<number> {
    return this.userRepository.count({
      where: {
        created_at: MoreThanOrEqual(date),
        ...(accountType ? { account_type: accountType } : {}),
      },
    });
  }

  /**
   * Count new user registrations grouped by day for the last `days` days.
   */
  async countRegistrationsByDay(
    days: number,
    accountType?: AccountType,
  ): Promise<{ date: string; count: string }[]> {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));

    const qb = this.userRepository
      .createQueryBuilder("u")
      .select("TO_CHAR(u.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("u.created_at >= :since", { since });

    if (accountType) {
      qb.andWhere("u.account_type = :accountType", { accountType });
    }

    return qb
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<{ date: string; count: string }>();
  }

  /**
   * Convert persistence entity to domain entity
   */
  toDomain(entity: User): DomainUser {
    return DomainUser.fromPersistence({
      id: entity.id,
      email: entity.email,
      password_hash: entity.password_hash,
      account_type: entity.account_type,
      roles: entity.roles || [UserRole.USER],
      email_verified: entity.email_verified,
      phone_verified: entity.phone_verified,
      status: entity.status,
      temp_password: entity.temp_password,
      terms_accepted: entity.terms_accepted,
      invited_by: entity.invited_by,
      invited_at: entity.invited_at,
      last_login_at: entity.last_login_at,
      referral_code: entity.referral_code,
      analytics_email_opt_in: entity.analytics_email_opt_in ?? false,
      avatar_url: entity.avatar_url ?? undefined,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  /**
   * Normalize roles read from a raw query. `simple-array` columns are stored
   * as comma-separated text, so getRawMany returns a string (or Postgres
   * array literal) rather than a JS array.
   */
  private normalizeRoles(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value.filter(Boolean);
    }
    if (typeof value === "string") {
      const inner = value.trim().replace(/^\{|\}$/g, "");
      return inner
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
    }
    return [];
  }
}
