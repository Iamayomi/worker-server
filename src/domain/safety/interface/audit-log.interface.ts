import { AuditAction, AuditSeverity, AuditTargetType } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface AuditLogProps {
  id?: string;
  actor_id?: string | null;
  actor_email?: string | null;
  action: AuditAction;
  target_type: AuditTargetType;
  target_id?: string | null;
  severity: AuditSeverity;
  ip_address?: string | null;
  user_agent?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: Date;
  updated_at: Date;
}

export interface AuditLogData {
  id: string;
  actor_id?: string | null;
  actor_email?: string | null;
  action: AuditAction;
  target_type: AuditTargetType;
  target_id?: string | null;
  severity: AuditSeverity;
  ip_address?: string | null;
  user_agent?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: Date;
}

export interface ListAuditLogsData {
  logs: AuditLogData[];
  pagination: PaginationMeta;
}

export interface RecordAuditData {
  log: AuditLogData;
}
