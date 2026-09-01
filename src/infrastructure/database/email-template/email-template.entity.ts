import { Entity, Column, Unique, Index } from "typeorm";
import {
  Collections,
  EmailTemplateCategory,
  EmailTemplateStatus,
} from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.EMAIL_TEMPLATES)
@Unique(["key"])
@Index(["key"])
@Index(["category"])
@Index(["status"])
export class EmailTemplate extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "varchar", length: 100, unique: true })
  key: string;

  @Column({ type: "enum", enum: EmailTemplateCategory })
  category: EmailTemplateCategory;

  @Column({ type: "varchar", length: 500 })
  subject: string;

  @Column({ type: "text" })
  html_content: string;

  @Column({ type: "text", nullable: true })
  text_content: string | null;

  @Column({ type: "simple-array" })
  variables: string[];

  @Column({
    type: "enum",
    enum: EmailTemplateStatus,
    default: EmailTemplateStatus.DRAFT,
  })
  status: EmailTemplateStatus;

  @Column({ type: "uuid", nullable: true })
  created_by: string | null;
}
