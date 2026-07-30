import { Entity, Column, Index } from "typeorm";
import { Collections, ReferralStatus } from "@/common";
import { BaseEntity } from "../base/base-entity";

@Entity(Collections.REFERRALS)
@Index(["partner_id"])
@Index(["status"])
export class ReferralEntity extends BaseEntity {
  @Column({ type: "uuid" })
  partner_id: string;

  @Column({ type: "uuid", nullable: true })
  referred_user_id: string;

  @Column({ type: "varchar", length: 255 })
  referred_email: string;

  @Column({ type: "varchar", length: 20, default: ReferralStatus.PENDING })
  status: ReferralStatus;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  commission: number;

  @Column({ type: "text", nullable: true })
  notes: string;
}
