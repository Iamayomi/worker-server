import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { LessThan, MoreThan, Repository } from "typeorm";
import { OtpCode } from "./otp.entity";
import { OtpStatus, OtpType } from "@/common";
import { IOtpRepository } from "@/domain/otp/interface/otp.repository.interface";
import { Otp } from "@/domain/otp/entities/otp.entity";

@Injectable()
export class OtpRepository implements IOtpRepository {
  constructor(
    @InjectRepository(OtpCode)
    private readonly repository: Repository<OtpCode>,
  ) {}

  async create(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    const entity = this.repository.create({
      reference: props.reference,
      otp: props.otp,
      userId: props.userId,
      email: props.email,
      type: props.type,
      status: props.status,
      attempts: props.attempts,
      maxAttempts: props.maxAttempts,
      expiresAt: props.expiresAt,
      verifiedAt: props.verifiedAt,
    });
    const saved = await this.repository.save(entity);
    return Otp.fromPersistence({
      id: saved.id,
      reference: saved.reference,
      otp: saved.otp,
      userId: saved.userId,
      email: saved.email,
      type: saved.type,
      status: saved.status,
      attempts: saved.attempts,
      maxAttempts: saved.maxAttempts,
      expiresAt: saved.expiresAt,
      verifiedAt: saved.verifiedAt,
      created_at: saved.createdAt,
      updated_at: saved.updatedAt,
    });
  }

  async save(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    await this.repository.update(
      { reference: props.reference },
      {
        status: props.status,
        attempts: props.attempts,
        verifiedAt: props.verifiedAt,
      },
    );
    const entity = await this.repository.findOne({
      where: { reference: props.reference },
    });
    if (!entity) throw new Error("OTP not found after save");
    return this.toDomain(entity);
  }

  async findById(id: string): Promise<Otp | null> {
    const entity = await this.repository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async findByReference(reference: string): Promise<Otp | null> {
    const entity = await this.repository.findOne({ where: { reference } });
    return entity ? this.toDomain(entity) : null;
  }

  async findActiveOtp(reference: string, otp: string): Promise<Otp | null> {
    const entity = await this.repository.findOne({
      where: {
        reference,
        otp,
        status: OtpStatus.PENDING,
        expiresAt: MoreThan(new Date()),
      },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findLatestByUser(userId: string, type: OtpType): Promise<Otp | null> {
    const entity = await this.repository.findOne({
      where: { userId, type },
      order: { createdAt: "DESC" },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findLatestPendingByUser(
    userId: string,
    type: OtpType,
  ): Promise<Otp | null> {
    const entity = await this.repository.findOne({
      where: { userId, type, status: OtpStatus.PENDING },
      order: { createdAt: "DESC" },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async incrementAttempts(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    const updated = otp.incrementAttempts();
    const updatedProps = updated.snapshot();
    await this.repository.update(
      { reference: props.reference },
      { attempts: updatedProps.attempts, status: updatedProps.status },
    );
    return updated;
  }

  async markVerified(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    await this.repository.update(
      { reference: props.reference },
      { status: OtpStatus.VERIFIED, verifiedAt: new Date() },
    );
    return otp.markVerified();
  }

  async markExpired(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    await this.repository.update(
      { reference: props.reference },
      { status: OtpStatus.EXPIRED },
    );
    return Otp.fromPersistence({ ...props, status: OtpStatus.EXPIRED });
  }

  async markFailed(otp: Otp): Promise<Otp> {
    const props = otp.snapshot();
    await this.repository.update(
      { reference: props.reference },
      { status: OtpStatus.FAILED },
    );
    return Otp.fromPersistence({ ...props, status: OtpStatus.FAILED });
  }

  async invalidatePendingOtps(userId: string, type: OtpType): Promise<void> {
    await this.repository.update(
      { userId, type, status: OtpStatus.PENDING },
      { status: OtpStatus.EXPIRED },
    );
  }

  async exists(reference: string): Promise<boolean> {
    return this.repository.exists({ where: { reference } });
  }

  async countPending(userId: string): Promise<number> {
    return this.repository.count({
      where: { userId, status: OtpStatus.PENDING },
    });
  }

  private toDomain(entity: OtpCode): Otp {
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
