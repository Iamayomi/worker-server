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
import { Collections } from "@/common";

@Entity(Collections.USERS)
@Unique(["email"])
@Index(["email"])
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 255 })
  email: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  full_name: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  username: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  phone: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  password_hash: string;

  @Column({ type: "boolean", default: false })
  is_email_verified: boolean;

  @Column({ type: "varchar", length: 50, default: "pending_verification" })
  status: string;

  @Column({ type: "simple-array", nullable: true })
  roles: string[];

  @Column({ type: "varchar", length: 500, nullable: true })
  avatar_url: string;

  @Column({ type: "varchar", length: 50, nullable: true })
  provider: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  provider_id: string;

  @Column({ type: "varchar", length: 10, default: "en" })
  language: string;

  @Column({ type: "timestamptz", nullable: true })
  last_login_at: Date;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at: Date;
}
