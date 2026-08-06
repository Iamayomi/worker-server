import { ContentType, ModerationAction, ModerationStatus } from "@/common";
import {
  ContentReportProps,
  ContentReportData,
} from "../interface/content-moderation.interface";

export class ContentReport {
  private constructor(private readonly props: ContentReportProps) {}

  static create(
    props: Pick<
      ContentReportProps,
      "reporter_id" | "target_type" | "target_id" | "reason"
    > &
      Partial<Pick<ContentReportProps, "description">>,
  ): ContentReport {
    const now = new Date();
    return new ContentReport({
      ...props,
      description: props.description?.trim() || null,
      status: ModerationStatus.PENDING,
      action_taken: ModerationAction.NONE,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: ContentReportProps): ContentReport {
    return new ContentReport({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get target_type(): ContentType {
    return this.props.target_type;
  }

  get target_id(): string {
    return this.props.target_id;
  }

  get status(): ModerationStatus {
    return this.props.status;
  }

  get action_taken(): ModerationAction {
    return this.props.action_taken;
  }

  update(patch: Partial<ContentReportProps>): ContentReport {
    return new ContentReport({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): ContentReportProps {
    return { ...this.props };
  }

  toJSON(): ContentReportData {
    return {
      id: this.props.id,
      reporter_id: this.props.reporter_id,
      reporter_email: this.props.reporter_email,
      target_type: this.props.target_type,
      target_id: this.props.target_id,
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
