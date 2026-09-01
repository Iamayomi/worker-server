import {
  JobRiskAssessmentProps,
  JobRiskAssessmentData,
  JobRiskSignal,
} from "../interface/job-risk.interface";
import { JobRiskLevel, JobRiskStatus } from "@/common";
export class JobRiskAssessment {
  private constructor(private readonly props: JobRiskAssessmentProps) {}

  static create(
    props: Omit<JobRiskAssessmentProps, "id" | "created_at" | "updated_at">,
  ): JobRiskAssessment {
    const now = new Date();
    return new JobRiskAssessment({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: JobRiskAssessmentProps): JobRiskAssessment {
    return new JobRiskAssessment({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get job_id(): string {
    return this.props.job_id;
  }

  get risk_score(): number {
    return this.props.risk_score;
  }

  get status(): JobRiskStatus {
    return this.props.status as JobRiskStatus;
  }

  review(
    reviewedBy: string,
    status: JobRiskStatus.PASS | JobRiskStatus.BLOCKED,
    adminNote?: string,
  ): JobRiskAssessment {
    return new JobRiskAssessment({
      ...this.props,
      status,
      reviewed_by: reviewedBy,
      reviewed_at: new Date(),
      admin_note: adminNote ?? this.props.admin_note,
      updated_at: new Date(),
    });
  }

  updateAssessment(
    riskScore: number,
    riskLevel: JobRiskLevel,
    status: JobRiskStatus,
    signals: JobRiskSignal[],
  ): JobRiskAssessment {
    return new JobRiskAssessment({
      ...this.props,
      risk_score: riskScore,
      risk_level: riskLevel,
      status,
      signals,
      updated_at: new Date(),
    });
  }

  snapshot(): JobRiskAssessmentProps {
    return { ...this.props };
  }

  toJSON(): JobRiskAssessmentData {
    return {
      id: this.props.id ?? "",
      jobId: this.props.job_id,
      clientProfileId: this.props.client_profile_id,
      riskScore: this.props.risk_score,
      riskLevel: this.props.risk_level as JobRiskLevel,
      status: this.props.status as JobRiskStatus,
      signals: this.props.signals,
      reviewedBy: this.props.reviewed_by ?? null,
      reviewedAt: this.props.reviewed_at ?? null,
      adminNote: this.props.admin_note ?? null,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
