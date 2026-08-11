import { Entity, Column, Index, ManyToOne, JoinColumn } from "typeorm";
import { Collections, ReferralStatus } from "@/common";
import { BaseEntity } from "../base/base-entity";
import { User } from "../user/user.entity";

@Entity(Collections.REFERRALS)
@Index(["partner_id"])
@Index(["status"])
export class Referral extends BaseEntity {
  @Column({ type: "uuid" })
  partner_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "partner_id" })
  partner: User;

  @Column({ type: "uuid", nullable: true })
  referred_user_id: string;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "referred_user_id" })
  referredUser: User;

  @Column({ type: "varchar", length: 255 })
  referred_email: string;

  @Column({ type: "varchar", length: 20, default: ReferralStatus.PENDING })
  status: ReferralStatus;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  commission: number;

  @Column({ type: "text", nullable: true })
  notes: string;
}
