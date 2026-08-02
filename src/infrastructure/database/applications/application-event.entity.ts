import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base";
import { ApplicationEntity } from "./application.entity";

@Entity("application_events")
@Index(["application_id", "created_at"])
export class ApplicationEventEntity extends BaseEntity {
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

  @ManyToOne(() => ApplicationEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "application_id" })
  application?: ApplicationEntity;
}
