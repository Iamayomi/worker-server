import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.VIDEO_PROVIDER_TOKENS)
@Unique(["user_id", "provider"])
@Index(["user_id"])
export class VideoProviderToken extends BaseEntity {
  @Column({ name: "user_id", type: "uuid" })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "varchar", length: 32 })
  provider!: string;

  @Column({
    name: "provider_email",
    type: "varchar",
    length: 255,
    nullable: true,
  })
  provider_email?: string;

  @Column({ name: "access_token_enc", type: "text" })
  access_token_enc!: string;

  @Column({ name: "refresh_token_enc", type: "text", nullable: true })
  refresh_token_enc?: string;

  @Column({ name: "expires_at", type: "timestamptz", nullable: true })
  expires_at?: Date;

  @Column({ type: "jsonb", nullable: true })
  scopes?: string[];
}
