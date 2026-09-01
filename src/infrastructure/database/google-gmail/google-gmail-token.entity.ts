import { Column, Entity, Index } from "typeorm";
import { BaseEntity } from "@/infrastructure/database/base";
import { Collections } from "@/common/enums/collection.enum";

@Entity(Collections.GOOGLE_GMAIL_TOKENS)
@Index(["user_id"])
export class GoogleGmailToken extends BaseEntity {
  @Column({ type: "uuid", unique: true })
  user_id!: string;

  @Column({
    name: "google_gmail",
    type: "varchar",
    length: 255,
    nullable: true,
  })
  google_gmail?: string;

  @Column({ name: "access_token_enc", type: "text" })
  access_token_enc!: string;

  @Column({ name: "refresh_token_enc", type: "text", nullable: true })
  refresh_token_enc?: string;

  @Column({ name: "expires_at", type: "timestamptz", nullable: true })
  expires_at?: Date;

  @Column({ type: "jsonb", nullable: true })
  scopes?: string[];
}
