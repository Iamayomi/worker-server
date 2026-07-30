import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Unique,
  Index,
} from "typeorm";
import {
  Collections,
  UserRole,
  RegistrationStatus,
  UserStatus,
  AccountType,
} from "@/common";

@Entity(Collections.USERS)
@Unique(["email"])
@Index(["email"])
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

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

  @Column({ type: "smallint", default: 1 })
  registration_step: number;

  @Column({
    type: "varchar",
    length: 20,
    default: RegistrationStatus.IN_PROGRESS,
  })
  registration_status: RegistrationStatus;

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

  @Column({ type: "uuid", nullable: true })
  invited_by: string;

  @Column({ type: "timestamp", nullable: true })
  invited_at: Date;

  @Column({ type: "timestamptz", nullable: true })
  last_login_at: Date;

  @Column({ type: "int", default: 0 })
  total_invited: number;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at: Date;
}
