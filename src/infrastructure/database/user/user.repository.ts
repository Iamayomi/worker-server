/**
 * =====================================================================================================
 * USER REPOSITORY - DATA ACCESS LAYER FOR USERS
 * =====================================================================================================
 *
 * @fileoverview Repository for User entity with user-specific operations
 * @author Worker Development Team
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
import { Repository } from "typeorm";
import { User } from "./user.entity";
import { User as DomainUser } from "@/domain/user/entities/user.entity";
import { UpdateUserData } from "@/domain/user/interface/user.interface";
import { TypeOrmBaseRepository } from "../base";
import { UserStatus, UserRole, AccountType } from "@/common";

@Injectable()
export class UserRepository extends TypeOrmBaseRepository<User> {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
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
   * Find user by email and return domain entity
   */
  async findByEmail(email: string): Promise<DomainUser | null> {
    const entity = await this.userRepository.findOne({ where: { email } });
    return entity ? this.toDomain(entity) : null;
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
  async save(user: DomainUser): Promise<DomainUser> {
    const props = user.snapshot();
    const entity = await this.userRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("User not found");
    Object.assign(entity, {
      email: props.email,
      password_hash: props.password_hash,
      account_type: props.account_type,
      roles: props.roles,
      registration_step: props.registration_step,
      registration_status: props.registration_status,
      email_verified: props.email_verified,
      phone_verified: props.phone_verified,
      status: props.status,
      invited_by: props.invited_by,
      invited_at: props.invited_at,
      last_login_at: props.last_login_at,
      total_invited: props.total_invited,
    });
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
  async getUserStatistics(): Promise<{
    totalUsers: number;
    activeUsers: number;
    pendingUsers: number;
    suspendedUsers: number;
  }> {
    const totalUsers = await this.userRepository.count();
    const activeUsers = await this.userRepository.count({
      where: { status: UserStatus.ACTIVE },
    });
    const pendingUsers = await this.userRepository.count({
      where: { status: UserStatus.PENDING_VERIFICATION },
    });
    const suspendedUsers = await this.userRepository.count({
      where: { status: UserStatus.SUSPENDED },
    });

    return { totalUsers, activeUsers, pendingUsers, suspendedUsers };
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
      registration_step: entity.registration_step,
      registration_status: entity.registration_status,
      email_verified: entity.email_verified,
      phone_verified: entity.phone_verified,
      status: entity.status,
      invited_by: entity.invited_by,
      invited_at: entity.invited_at,
      last_login_at: entity.last_login_at,
      total_invited: entity.total_invited ?? 0,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
