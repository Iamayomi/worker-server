import { ContentType, ModerationAction, ModerationStatus } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface ContentReportProps {
  id?: string;
  reporter_id: string;
  target_type: ContentType;
  target_id: string;
  reason: string;
  description?: string | null;
  status: ModerationStatus;
  action_taken: ModerationAction;
  admin_id?: string | null;
  admin_note?: string | null;
  resolved_at?: Date | null;
  reporter_email?: string;
  created_at: Date;
  updated_at: Date;
}

export interface ContentReportData {
  id: string;
  reporter_id: string;
  reporter_email?: string;
  target_type: ContentType;
  target_id: string;
  reason: string;
  description?: string | null;
  status: ModerationStatus;
  action_taken: ModerationAction;
  admin_id?: string | null;
  admin_note?: string | null;
  resolved_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateContentReportData {
  report: ContentReportData;
}

export interface ListContentReportsData {
  reports: ContentReportData[];
  pagination: PaginationMeta;
  stats: {
    total: number;
    byStatus: Record<string, number>;
  };
}

export interface ReviewContentReportData {
  report: ContentReportData;
  contentRemoved: boolean;
}
