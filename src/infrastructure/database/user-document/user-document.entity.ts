import { Column, Entity, Index } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import {
  Collections,
  DocumentType,
  VerificationStatus,
  VerificationType,
} from "@/common";

@Entity(Collections.USER_DOCUMENTS)
@Index(["user_id"], { unique: true })
@Index(["verification_status"])
export class UserDocument extends BaseEntity {
  @Column({ name: "user_id", type: "uuid", unique: true })
  user_id: string;

  @Column({
    name: "verification_status",
    type: "varchar",
    length: 20,
    default: VerificationStatus.UNVERIFIED,
  })
  verification_status: VerificationStatus;

  @Column({
    name: "verification_type",
    type: "varchar",
    length: 20,
    nullable: true,
  })
  verification_type: VerificationType | null;

  @Column({ name: "document_urls", type: "jsonb", default: () => "'[]'" })
  document_urls: string[];

  @Column({ name: "document_types", type: "jsonb", default: () => "'[]'" })
  document_types: DocumentType[];

  @Column({ name: "verification_notes", type: "text", nullable: true })
  verification_notes: string | null;

  @Column({ name: "submitted_at", type: "timestamptz", nullable: true })
  submitted_at: Date | null;

  @Column({ name: "reviewed_at", type: "timestamptz", nullable: true })
  reviewed_at: Date | null;

  @Column({ name: "reviewed_by", type: "uuid", nullable: true })
  reviewed_by: string | null;
}
