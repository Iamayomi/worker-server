import { Entity, Column, Index } from "typeorm";
import { BaseEntity } from "../base/base-entity";

@Entity("education")
@Index(["talent_id", "start_date"])
export class EducationEntity extends BaseEntity {
  @Column({ type: "uuid", name: "talent_id" })
  talent_id: string;

  @Column({ type: "varchar", length: 255 })
  institution: string;

  @Column({ type: "varchar", length: 255 })
  degree: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  field_of_study: string;

  @Column({ type: "date" })
  start_date: Date;

  @Column({ type: "date", nullable: true })
  end_date: Date;

  @Column({ type: "boolean", default: false })
  is_current: boolean;

  @Column({ type: "varchar", length: 50, nullable: true })
  grade: string;

  @Column({ type: "text", nullable: true })
  description: string;
}
