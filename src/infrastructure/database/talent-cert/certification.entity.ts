import { Entity, Column, Index } from "typeorm";
import { BaseEntity } from "../base/base-entity";

@Entity("certifications")
@Index(["talent_id", "issue_date"])
export class CertificationEntity extends BaseEntity {
  @Column({ type: "uuid", name: "talent_id" })
  talent_id: string;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "varchar", length: 255 })
  issuer: string;

  @Column({ type: "date" })
  issue_date: Date;

  @Column({ type: "date", nullable: true })
  expiry_date: Date;

  @Column({ type: "text", nullable: true })
  credential_url: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  credential_id: string;

  @Column({ type: "text", nullable: true })
  description: string;
}
