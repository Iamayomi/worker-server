import { AuditProps, AuditData } from "../interface/audit.interface";

export class Audit {
  private constructor(private readonly props: AuditProps) {}

  static create(
    props: Omit<AuditProps, "id" | "created_at">,
  ): Audit {
    return new Audit({
      ...props,
      created_at: new Date(),
    });
  }

  static fromPersistence(props: AuditProps): Audit {
    return new Audit({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  snapshot(): AuditProps {
    return { ...this.props };
  }

  toJSON(): AuditData {
    return {
      id: this.props.id ?? "",
      userId: this.props.user_id,
      action: this.props.action,
      entityType: this.props.entity_type,
      entityId: this.props.entity_id,
      metadata: this.props.metadata,
      ipAddress: this.props.ip_address,
      deviceInfo: this.props.device_info,
      createdAt: this.props.created_at,
    };
  }
}
