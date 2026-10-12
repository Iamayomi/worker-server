import { Entity, Column, Index, ManyToOne, JoinColumn } from "typeorm";
import { Collections, UserRole, UserStatus, AccountType } from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.USERS)
@Index(["email"], { unique: true, where: "deleted_at IS NULL" })
export class User extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  email: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  password_hash: string;

  @Column({
    type: "varchar",
    length: 20,
    default: AccountType.CLIENT,
  })
  account_type: AccountType;

  @Column({ type: "simple-array", default: UserRole.USER })
  roles: UserRole[];

  @Column({ type: "boolean", default: false })
  email_verified: boolean;

  @Column({ type: "boolean", default: false })
  phone_verified: boolean;

  @Column({
    type: "varchar",
    length: 20,
    default: UserStatus.PENDING_VERIFICATION,
  })
  status: UserStatus;

  @Column({ type: "boolean", default: false })
  temp_password: boolean;

  @Column({ type: "boolean", default: false })
  terms_accepted: boolean;

  @Column({ type: "uuid", nullable: true })
  invited_by: string;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "invited_by" })
  inviter: User;

  @Column({ type: "timestamp", nullable: true })
  invited_at: Date;

  @Column({ type: "timestamptz", nullable: true })
  last_login_at: Date;

  @Column({ type: "varchar", length: 12, nullable: true, unique: true })
  referral_code: string;

  @Column({ type: "boolean", default: false })
  analytics_email_opt_in: boolean;

  @Column({ type: "varchar", length: 2048, nullable: true })
  avatar_url: string | null;
}
