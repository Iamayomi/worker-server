/**
 * =====================================================================================================
 * OTP REPOSITORY - DATA ACCESS LAYER FOR OTP CODES
 * =====================================================================================================
 *
 * @fileoverview Repository for OtpCode entity with OTP-specific operations
 * @author Worker Development Team
 * @version 1.0.0
 * @since 2025
 *
 * DESCRIPTION:
 * Extends base repository with OTP-specific queries for verification,
 * expiration, and attempt management.
 *
 * FEATURES:
 * - Active OTP lookups
 * - OTP status management
 * - Attempt tracking
 * - Expiration handling
 *
 * =====================================================================================================
 */

import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, MoreThan } from "typeorm";
import { OtpCode } from "./otp.entity";
import { OtpStatus, OtpType } from "@/common";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class OtpRepository extends TypeOrmBaseRepository<OtpCode> {
  constructor(
    @InjectRepository(OtpCode)
    private readonly otpRepository: Repository<OtpCode>,
  ) {
    super(otpRepository);
  }

  /**
   * Save domain OTP entity
   */
  async save(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    await this.otpRepository.update(
      { reference: props.reference },
      {
        status: props.status,
        attempts: props.attempts,
        verifiedAt: props.verifiedAt,
      },
    );
    const entity = await this.otpRepository.findOne({
      where: { reference: props.reference },
    });
    if (!entity) throw new Error("OTP not found after save");
    return this.toDomain(entity);
  }

  /**
   * Find OTP by ID and return domain entity
   */
  async findByIdDomain(id: string): Promise<Otp | null> {
    const entity = await this.otpRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Find OTP by reference
   */
  async findByReference(reference: string): Promise<Otp | null> {
    const entity = await this.otpRepository.findOne({ where: { reference } });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Find active OTP by reference and code
   */
  async findActiveOtp(reference: string, otp: string): Promise<Otp | null> {
    const entity = await this.otpRepository.findOne({
      where: {
        reference,
        otp,
        status: OtpStatus.PENDING,
        expiresAt: MoreThan(new Date()),
      },
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Find latest OTP by user and type
   */
  async findLatestByUser(userId: string, type: OtpType): Promise<Otp | null> {
    const entity = await this.otpRepository.findOne({
      where: { userId, type },
      order: { createdAt: "DESC" },
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Find latest pending OTP by user and type
   */
  async findLatestPendingByUser(
    userId: string,
    type: OtpType,
  ): Promise<Otp | null> {
    const entity = await this.otpRepository.findOne({
      where: { userId, type, status: OtpStatus.PENDING },
      order: { createdAt: "DESC" },
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Increment OTP attempts
   */
  async incrementAttempts(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    const updated = otp.incrementAttempts();
    const updatedProps = updated.snapshot();
    await this.otpRepository.update(
      { reference: props.reference },
      { attempts: updatedProps.attempts, status: updatedProps.status },
    );
    return updated;
  }

  /**
   * Mark OTP as verified
   */
  async markVerified(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    await this.otpRepository.update(
      { reference: props.reference },
      { status: OtpStatus.VERIFIED, verifiedAt: new Date() },
    );
    return otp.markVerified();
  }

  /**
   * Mark OTP as expired
   */
  async markExpired(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    await this.otpRepository.update(
      { reference: props.reference },
      { status: OtpStatus.EXPIRED },
    );
    return Otp.fromPersistence({ ...props, status: OtpStatus.EXPIRED });
  }

  /**
   * Mark OTP as failed
   */
  async markFailed(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    await this.otpRepository.update(
      { reference: props.reference },
      { status: OtpStatus.FAILED },
    );
    return Otp.fromPersistence({ ...props, status: OtpStatus.FAILED });
  }

  /**
   * Invalidate all pending OTPs for a user and type
   */
  async invalidatePendingOtps(userId: string, type: OtpType): Promise<void> {
    await this.otpRepository.update(
      { userId, type, status: OtpStatus.PENDING },
      { status: OtpStatus.EXPIRED },
    );
  }

  /**
   * Check if OTP exists by reference
   */
  async exists(reference: string): Promise<boolean> {
    return this.otpRepository.exists({ where: { reference } });
  }

  /**
   * Count pending OTPs for a user
   */
  async countPending(userId: string): Promise<number> {
    return this.otpRepository.count({
      where: { userId, status: OtpStatus.PENDING },
    });
  }

  /**
   * Find OTPs by user ID
   */
  async findByUserId(userId: string): Promise<Otp[]> {
    const entities = await this.otpRepository.find({
      where: { userId },
      order: { createdAt: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Find OTPs by type
   */
  async findByType(type: OtpType): Promise<Otp[]> {
    const entities = await this.otpRepository.find({
      where: { type },
      order: { createdAt: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Find OTPs by status
   */
  async findByStatus(status: OtpStatus): Promise<Otp[]> {
    const entities = await this.otpRepository.find({
      where: { status },
      order: { createdAt: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Get OTP statistics
   */
  async getOtpStatistics(): Promise<{
    totalOtps: number;
    pendingOtps: number;
    verifiedOtps: number;
    expiredOtps: number;
    failedOtps: number;
  }> {
    const totalOtps = await this.otpRepository.count();
    const pendingOtps = await this.otpRepository.count({
      where: { status: OtpStatus.PENDING },
    });
    const verifiedOtps = await this.otpRepository.count({
      where: { status: OtpStatus.VERIFIED },
    });
    const expiredOtps = await this.otpRepository.count({
      where: { status: OtpStatus.EXPIRED },
    });
    const failedOtps = await this.otpRepository.count({
      where: { status: OtpStatus.FAILED },
    });

    return { totalOtps, pendingOtps, verifiedOtps, expiredOtps, failedOtps };
  }

  /**
   * Convert persistence entity to domain entity
   */
  toDomain(entity: OtpCode): Otp {
    return Otp.fromPersistence({
      id: entity.id,
      reference: entity.reference,
      otp: entity.otp,
      userId: entity.userId,
      email: entity.email,
      type: entity.type,
      status: entity.status,
      attempts: entity.attempts,
      maxAttempts: entity.maxAttempts,
      expiresAt: entity.expiresAt,
      verifiedAt: entity.verifiedAt,
      created_at: entity.createdAt,
      updated_at: entity.updatedAt,
    });
  }
}
