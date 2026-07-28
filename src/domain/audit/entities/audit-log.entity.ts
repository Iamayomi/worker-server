import { AuditLogProps } from "../interface/audit-log.interface";

export class AuditLog {
  private constructor(private readonly props: AuditLogProps) {}

  static create(
    props: Omit<AuditLogProps, "id" | "created_at"> & {
      id?: string;
    },
  ): AuditLog {
    const now = new Date();
    return new AuditLog({
      ...props,
      created_at: now,
    });
  }

  static fromPersistence(props: AuditLogProps): AuditLog {
    return new AuditLog({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get action(): string {
    return this.props.action;
  }

  get entity_type(): string {
    return this.props.entity_type;
  }

  get entity_id(): string {
    return this.props.entity_id;
  }

  get metadata(): Record<string, any> | undefined {
    return this.props.metadata;
  }

  get ip_address(): string | undefined {
    return this.props.ip_address;
  }

  get user_agent(): string | undefined {
    return this.props.user_agent;
  }

  get created_at(): Date {
    return this.props.created_at;
  }

  snapshot(): AuditLogProps {
    return { ...this.props };
  }

  toJSON() {
    return {
      id: this.props.id ?? "",
      userId: this.props.user_id,
      action: this.props.action,
      entityType: this.props.entity_type,
      entityId: this.props.entity_id,
      metadata: this.props.metadata,
      ipAddress: this.props.ip_address,
      userAgent: this.props.user_agent,
      createdAt: this.props.created_at,
    };
  }
}
