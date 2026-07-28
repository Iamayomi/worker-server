import { Entity, Column, Unique, Index } from "typeorm";
import { Collections, PartnerType, VerificationStatus } from "@/common";
import { BaseEntity } from "../base/base-entity";

@Entity(Collections.PARTNER_PROFILES)
@Unique(["user_id"])
@Index(["user_id"])
@Index(["organization_name"])
@Index(["partner_type"])
@Index(["country"])
@Index(["verification_status"])
export class PartnerProfileEntity extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 200 })
  organization_name: string;

  @Column({ type: "varchar", length: 50, nullable: true })
  partner_type: PartnerType;

  @Column({ type: "text", nullable: true })
  website: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  country: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "text", nullable: true })
  logo_url: string;

  @Column({ type: "varchar", length: 100 })
  contact_first_name: string;

  @Column({ type: "varchar", length: 100 })
  contact_last_name: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  phone: string;

  @Column({ type: "varchar", length: 20, default: VerificationStatus.PENDING })
  verification_status: VerificationStatus;
}
