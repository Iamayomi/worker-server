import { AuditAction, AuditSeverity, AuditTargetType } from "@/common";
import { AuditLogProps, AuditLogData } from "../interface/audit-log.interface";

export class AuditLog {
  private constructor(private readonly props: AuditLogProps) {}

  static create(
    props: Pick<
      AuditLogProps,
      "actor_id" | "action" | "target_type" | "target_id" | "severity"
    > &
      Partial<
        Pick<
          AuditLogProps,
          "actor_email" | "ip_address" | "user_agent" | "metadata"
        >
      >,
  ): AuditLog {
    const now = new Date();
    return new AuditLog({
      ...props,
      actor_email: props.actor_email ?? null,
      target_id: props.target_id ?? null,
      ip_address: props.ip_address ?? null,
      user_agent: props.user_agent ?? null,
      metadata: props.metadata ?? null,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: AuditLogProps): AuditLog {
    return new AuditLog({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get action(): AuditAction {
    return this.props.action;
  }

  get target_type(): AuditTargetType {
    return this.props.target_type;
  }

  get severity(): AuditSeverity {
    return this.props.severity;
  }

  snapshot(): AuditLogProps {
    return { ...this.props };
  }

  toJSON(): AuditLogData {
    return {
      id: this.props.id,
      actor_id: this.props.actor_id,
      actor_email: this.props.actor_email,
      action: this.props.action,
      target_type: this.props.target_type,
      target_id: this.props.target_id,
      severity: this.props.severity,
      ip_address: this.props.ip_address,
      user_agent: this.props.user_agent,
      metadata: this.props.metadata,
      created_at: this.props.created_at,
    };
  }
}
