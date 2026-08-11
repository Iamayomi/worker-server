import { Entity, Column, Unique, Index, ManyToOne, JoinColumn } from "typeorm";
import { Collections, VerificationStatus } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.CLIENT_PROFILES)
@Unique(["user_id"])
@Index(["user_id"])
@Index(["company_name"])
@Index(["industry"])
@Index(["country"])
@Index(["verification_status"])
export class ClientProfile extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "varchar", length: 200 })
  company_name: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  industry?: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  company_size?: string;

  @Column({ type: "text", nullable: true })
  website?: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  country?: string;

  @Column({ type: "text", nullable: true })
  company_description?: string;

  @Column({ type: "text", nullable: true })
  logo_url?: string;

  @Column({ type: "varchar", length: 100 })
  contact_first_name: string;

  @Column({ type: "varchar", length: 100 })
  contact_last_name: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  phone?: string;

  @Column({ type: "varchar", length: 20, default: VerificationStatus.PENDING })
  verification_status: VerificationStatus;
}
