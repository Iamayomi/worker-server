import { Entity, Column, Index } from "typeorm";
import { BaseEntity } from "../base/base-entity";

@Entity("resumes")
@Index(["talent_id"])
export class ResumeEntity extends BaseEntity {
  @Column({ type: "uuid", name: "talent_id" })
  talent_id: string;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "text" })
  file_url: string;

  @Column({ type: "varchar", length: 50, nullable: true })
  file_type: string;

  @Column({ type: "boolean", default: false })
  is_primary: boolean;
}
