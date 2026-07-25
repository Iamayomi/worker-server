import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
} from "typeorm";
import { OtpStatus, OtpType, Collections } from "@/common";

@Entity(Collections.OTP_CODES)
// 🚀 PERFORMANCE INDEXES (Critical for production scale)
@Unique(["reference"])
@Index(["userId"])
@Index(["email"])
@Index(["type"])
@Index(["status"])
@Index(["expiresAt"])
@Index(["createdAt"])
@Index(["userId", "type", "status"])
export class OtpCode {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({
    type: "varchar",
    unique: true,
    length: 64,
  })
  reference: string;

  @Column({
    type: "varchar",
    length: 10,
  })
  otp: string;

  @Column({
    type: "uuid",
  })
  userId: string;

  @Column({
    type: "varchar",
    length: 255,
  })
  email: string;

  @Column({
    type: "enum",
    enum: OtpType,
    default: OtpType.EMAIL_VERIFICATION,
  })
  type: OtpType;

  @Column({
    type: "enum",
    enum: OtpStatus,
    default: OtpStatus.PENDING,
  })
  status: OtpStatus;

  @Column({
    type: "int",
    default: 0,
  })
  attempts: number;

  @Column({
    type: "int",
    default: 3,
  })
  maxAttempts: number;

  @Column({
    type: "timestamptz",
  })
  expiresAt: Date;

  @Column({
    type: "timestamptz",
    nullable: true,
  })
  verifiedAt?: Date;

  @CreateDateColumn({
    type: "timestamptz",
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: "timestamptz",
  })
  updatedAt: Date;
}
