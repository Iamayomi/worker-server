import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { Application } from "./application.entity";

@Entity(Collections.APPLICATION_EVENTS)
@Index(["application_id", "created_at"])
export class ApplicationEvent extends BaseEntity {
  @Column({ name: "application_id", type: "uuid" })
  application_id!: string;

  @Column({ name: "from_status", type: "varchar", length: 30, nullable: true })
  from_status?: string;

  @Column({ name: "to_status", type: "varchar", length: 30 })
  to_status!: string;

  @Column({ name: "actor_id", type: "uuid", nullable: true })
  actor_id?: string;

  @Column({ name: "actor_role", type: "varchar", length: 30, nullable: true })
  actor_role?: string;

  @Column({ type: "text", nullable: true })
  note?: string;

  @ManyToOne(() => Application, { onDelete: "CASCADE" })
  @JoinColumn({ name: "application_id" })
  application?: Application;
}
