import { FraudSeverity, FraudSignalStatus, FraudSignalType } from "@/common";
import {
  FraudSignalProps,
  FraudSignalData,
} from "../interface/fraud.interface";

export class FraudSignal {
  private constructor(private readonly props: FraudSignalProps) {}

  static create(
    props: Pick<
      FraudSignalProps,
      | "user_id"
      | "user_email"
      | "signal_type"
      | "severity"
      | "description"
      | "status"
    > &
      Partial<
        Pick<FraudSignalProps, "metadata" | "ip_address" | "device_info">
      >,
  ): FraudSignal {
    const now = new Date();
    return new FraudSignal({
      ...props,
      status: FraudSignalStatus.OPEN,
      metadata: props.metadata ?? null,
      ip_address: props.ip_address ?? null,
      device_info: props.device_info ?? null,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: FraudSignalProps): FraudSignal {
    return new FraudSignal({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get signal_type(): FraudSignalType {
    return this.props.signal_type;
  }

  get severity(): FraudSeverity {
    return this.props.severity;
  }

  get status(): FraudSignalStatus {
    return this.props.status;
  }

  update(patch: Partial<FraudSignalProps>): FraudSignal {
    return new FraudSignal({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): FraudSignalProps {
    return { ...this.props };
  }

  toJSON(): FraudSignalData {
    return {
      id: this.props.id,
      user_id: this.props.user_id,
      user_email: this.props.user_email,
      signal_type: this.props.signal_type,
      severity: this.props.severity,
      status: this.props.status,
      description: this.props.description,
      metadata: this.props.metadata,
      ip_address: this.props.ip_address,
      device_info: this.props.device_info,
      reviewed_by: this.props.reviewed_by,
      reviewed_at: this.props.reviewed_at,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }
}
