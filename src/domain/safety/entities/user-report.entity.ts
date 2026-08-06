import { ReportAction, ReportReason, ReportStatus } from "@/common";
import { UserReportProps, ReportData } from "../interface/safety.interface";

export class UserReport {
  private constructor(private readonly props: UserReportProps) {}

  static create(
    props: Pick<
      UserReportProps,
      "reporter_id" | "reported_id" | "reason" | "description"
    >,
  ): UserReport {
    const now = new Date();
    return new UserReport({
      ...props,
      status: ReportStatus.PENDING,
      action_taken: ReportAction.NONE,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: UserReportProps): UserReport {
    return new UserReport({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get reporter_id(): string {
    return this.props.reporter_id;
  }

  get reported_id(): string {
    return this.props.reported_id;
  }

  get reason(): ReportReason {
    return this.props.reason;
  }

  get description(): string | undefined {
    return this.props.description;
  }

  get status(): ReportStatus {
    return this.props.status;
  }

  get action_taken(): ReportAction {
    return this.props.action_taken;
  }

  update(patch: Partial<UserReportProps>): UserReport {
    return new UserReport({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): UserReportProps {
    return { ...this.props };
  }

  toJSON(): ReportData {
    return {
      id: this.props.id,
      reporter_id: this.props.reporter_id,
      reporter_email: this.props.reporter_email,
      reported_id: this.props.reported_id,
      reported_email: this.props.reported_email,
      reason: this.props.reason,
      description: this.props.description,
      status: this.props.status,
      action_taken: this.props.action_taken,
      admin_id: this.props.admin_id,
      admin_note: this.props.admin_note,
      resolved_at: this.props.resolved_at,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }
}
