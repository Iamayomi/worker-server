import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.GOOGLE_CALENDAR_TOKENS)
@Index(["user_id"])
export class GoogleCalendarToken extends BaseEntity {
  @Column({ type: "uuid", unique: true })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({
    name: "google_email",
    type: "varchar",
    length: 255,
    nullable: true,
  })
  google_email?: string;

  @Column({ name: "access_token_enc", type: "text" })
  access_token_enc!: string;

  @Column({ name: "refresh_token_enc", type: "text", nullable: true })
  refresh_token_enc?: string;

  @Column({ name: "expires_at", type: "timestamptz", nullable: true })
  expires_at?: Date;

  @Column({ type: "jsonb", nullable: true })
  scopes?: string[];
}
