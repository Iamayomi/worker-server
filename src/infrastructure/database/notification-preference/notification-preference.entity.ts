import { Column, Entity, Index, Unique, ManyToOne, JoinColumn } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { NotificationPreferences } from "@/domain/notifications/interface/notification-preference.interface";
import { User } from "../user/user.entity";

@Entity(Collections.NOTIFICATION_PREFERENCES)
@Unique(["user_id"])
@Index(["user_id"])
export class NotificationPreference extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "jsonb" })
  preferences: Partial<NotificationPreferences>;
}
