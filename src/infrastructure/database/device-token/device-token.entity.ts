import { Entity, Column, Index, ManyToOne, JoinColumn } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

export enum DevicePlatform {
  IOS = "ios",
  ANDROID = "android",
  WEB = "web",
}

@Entity(Collections.DEVICE_TOKENS)
@Index(["user_id", "platform"])
@Index(["token"], { unique: true })
export class DeviceToken extends BaseEntity {
  @Column({ type: "uuid" })
  @Index()
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "varchar", length: 512 })
  token: string;

  @Column({ type: "enum", enum: DevicePlatform })
  platform: DevicePlatform;

  @Column({ type: "boolean", default: true })
  is_active: boolean;
}
