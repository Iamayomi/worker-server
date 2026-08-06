import { FraudSeverity, FraudSignalStatus, FraudSignalType } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface FraudSignalProps {
  id?: string;
  user_id: string;
  user_email?: string;
  signal_type: FraudSignalType;
  severity: FraudSeverity;
  status: FraudSignalStatus;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
  ip_address?: string | null;
  device_info?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface FraudSignalData {
  id: string;
  user_id: string;
  user_email?: string;
  signal_type: FraudSignalType;
  severity: FraudSeverity;
  status: FraudSignalStatus;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
  ip_address?: string | null;
  device_info?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface RecordFraudSignalData {
  signal: FraudSignalData;
  riskScore: number;
}

export interface ListFraudSignalsData {
  signals: FraudSignalData[];
  pagination: PaginationMeta;
  stats: {
    total: number;
    byStatus: Record<string, number>;
    bySeverity: Record<string, number>;
  };
}

export interface ReviewFraudSignalData {
  signal: FraudSignalData;
}

export interface GetFraudRiskScoreData {
  userId: string;
  riskScore: number;
  riskLevel: FraudSeverity;
  openSignals: number;
  breakdown: Record<string, number>;
}
