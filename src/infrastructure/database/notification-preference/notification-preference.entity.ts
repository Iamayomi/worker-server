import { Column, Entity, Index, Unique } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { NotificationPreferences } from "@/domain/notifications/interface/notification-preference.interface";

@Entity(Collections.NOTIFICATION_PREFERENCES)
@Unique(["userId"])
@Index(["userId"])
export class NotificationPreferenceEntity extends BaseEntity {
  @Column({ type: "uuid" })
  userId: string;

  @Column({ type: "jsonb" })
  preferences: Partial<NotificationPreferences>;
}
