import { AuditActionType } from "@/common/constants/audit-actions.constant";
import { PaginationMetadata } from "@/common";

export interface AuditProps {
  id?: string;
  user_id: string;
  action: AuditActionType;
  entity_type: string;
  entity_id?: string;
  metadata?: Record<string, unknown>;
  ip_address?: string;
  device_info?: string;
  created_at: Date;
}

export interface AuditData {
  id: string;
  userId: string;
  action: AuditActionType;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  deviceInfo?: string;
  createdAt: Date;
}

export interface ListAuditsData {
  items: AuditData[];
  pagination: PaginationMetadata;
}
