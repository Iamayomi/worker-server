import {
  Entity,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Collections } from "@/common";

export enum DevicePlatform {
  IOS = "ios",
  ANDROID = "android",
  WEB = "web",
}

@Entity(Collections.DEVICE_TOKENS)
@Index(["user_id", "platform"])
@Index(["token"], { unique: true })
export class DeviceTokenEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  @Index()
  user_id: string;

  @Column({ type: "varchar", length: 512 })
  token: string;

  @Column({ type: "enum", enum: DevicePlatform })
  platform: DevicePlatform;

  @Column({ type: "boolean", default: true })
  is_active: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;
}
