import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections } from "@/common";
import { User } from "../user/user.entity";

@Entity(Collections.JOB_ALERTS)
@Index(["user_id"])
@Index(["active"])
export class JobAlert extends BaseEntity {
  @Column({ name: "user_id", type: "uuid" })
  user_id: string;

  @Column({ name: "role", type: "varchar", length: 255, nullable: true })
  role?: string | null;

  @Column({ name: "location", type: "varchar", length: 255, nullable: true })
  location?: string | null;

  @Column({ name: "country", type: "varchar", length: 100, nullable: true })
  country?: string | null;

  @Column({ name: "salary_min", type: "integer", nullable: true })
  salary_min?: number | null;

  @Column({ name: "currency", type: "varchar", length: 10, nullable: true })
  currency?: string | null;

  @Column({ name: "skills", type: "jsonb", default: [] })
  skills: string[];

  @Column({ name: "active", type: "boolean", default: true })
  active: boolean;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;
}
