import { ReportAction, ReportReason, ReportStatus } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface UserReportProps {
  id?: string;
  reporter_id: string;
  reported_id: string;
  reason: ReportReason;
  description?: string | null;
  status: ReportStatus;
  action_taken: ReportAction;
  admin_id?: string | null;
  admin_note?: string | null;
  resolved_at?: Date | null;
  reporter_email?: string;
  reported_email?: string;
  created_at: Date;
  updated_at: Date;
}

export interface ReportData {
  id: string;
  reporter_id: string;
  reporter_email?: string;
  reported_id: string;
  reported_email?: string;
  reason: ReportReason;
  description?: string | null;
  status: ReportStatus;
  action_taken: ReportAction;
  admin_id?: string | null;
  admin_note?: string | null;
  resolved_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface UserBlockProps {
  id?: string;
  blocker_id: string;
  blocked_id: string;
  reason?: string | null;
  blocker_email?: string;
  blocked_email?: string;
  created_at: Date;
  updated_at: Date;
}

export interface BlockData {
  id: string;
  blocker_id: string;
  blocker_email?: string;
  blocked_id: string;
  blocked_email?: string;
  reason?: string | null;
  created_at: Date;
  updated_at: Date;
}

// ============================================
// USE CASE RESPONSE DATA
// ============================================

export interface CreateReportData {
  report: ReportData;
}

export interface ListReportsData {
  reports: ReportData[];
  pagination: PaginationMeta;
  stats: {
    total: number;
    byStatus: Record<string, number>;
  };
}

export interface ReviewReportData {
  report: ReportData;
}

export interface BlockUserData {
  block: BlockData;
  message?: string;
}

export interface ListBlockedUsersData {
  blocks: BlockData[];
  pagination: PaginationMeta;
}

export interface ListAllBlocksData {
  blocks: BlockData[];
  pagination: PaginationMeta;
}

export interface RemoveBlockData {
  blockId: string;
}
