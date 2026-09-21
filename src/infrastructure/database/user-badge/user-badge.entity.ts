import { Column, Entity, Index } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { BadgeStatus, BadgeTier, Collections } from "@/common";

@Entity(Collections.USER_BADGES)
@Index(["user_id"], { unique: true })
@Index(["status"])
export class UserBadge extends BaseEntity {
  @Column({ name: "user_id", type: "uuid", unique: true })
  user_id: string;

  @Column({
    name: "tier",
    type: "varchar",
    length: 10,
    default: BadgeTier.NONE,
  })
  tier: BadgeTier;

  @Column({
    name: "status",
    type: "varchar",
    length: 10,
    default: BadgeStatus.NONE,
  })
  status: BadgeStatus;

  @Column({ name: "tx_ref", type: "varchar", nullable: true })
  tx_ref: string | null;

  @Column({ name: "purchased_at", type: "timestamptz", nullable: true })
  purchased_at: Date | null;

  @Column({ name: "expires_at", type: "timestamptz", nullable: true })
  expires_at: Date | null;
}
