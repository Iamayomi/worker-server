import { Entity, Column, Index } from "typeorm";
import { BaseEntity } from "../base/base-entity";

@Entity("work_experiences")
@Index(["talent_id", "start_date"])
export class WorkExperienceEntity extends BaseEntity {
  @Column({ type: "uuid", name: "talent_id" })
  talent_id: string;

  @Column({ type: "varchar", length: 255 })
  company_name: string;

  @Column({ type: "varchar", length: 255 })
  role: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "date" })
  start_date: Date;

  @Column({ type: "date", nullable: true })
  end_date: Date;

  @Column({ type: "boolean", default: false })
  is_current: boolean;
}
