import { Column, Entity, Index, Unique } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections } from "@/common";

@Entity(Collections.JOB_ALERT_SUBSCRIPTIONS)
@Unique(["email"])
@Index(["active"])
export class JobAlertSubscription extends BaseEntity {
  @Column({ name: "email", type: "varchar", length: 320 })
  email: string;

  @Column({ name: "active", type: "boolean", default: true })
  active: boolean;
}
