import {
  JobRiskSignalType,
  JobRiskSeverity,
  JobRiskLevel,
  JobRiskStatus,
} from "@/common";

export interface JobRiskSignal {
  type: JobRiskSignalType;
  severity: JobRiskSeverity;
  weight: number;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface JobRiskAssessmentProps {
  id?: string;
  job_id: string;
  client_profile_id: string;
  risk_score: number;
  risk_level: string;
  status: string;
  signals: JobRiskSignal[];
  reviewed_by?: string | null;
  reviewed_at?: Date | null;
  admin_note?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface JobRiskAssessmentData {
  id: string;
  jobId: string;
  clientProfileId: string;
  riskScore: number;
  riskLevel: JobRiskLevel;
  status: JobRiskStatus;
  signals: JobRiskSignal[];
  reviewedBy: string | null;
  reviewedAt: Date | null;
  adminNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListFlaggedJobsData {
  assessments: JobRiskAssessmentData[];
  total: number;
}

export interface JobRiskStatsData {
  byStatus: Record<string, number>;
  byRiskLevel: Record<string, number>;
}

export interface ReviewJobRiskInput {
  reviewedBy: string;
  status: JobRiskStatus.PASS | JobRiskStatus.BLOCKED;
  adminNote?: string;
}
