import { IApiResponse } from "@/common/interface/response.interface";

// ============================================
// ENTITIES
// ============================================

export interface AuditLogProps {
  id?: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: Date;
}

export interface AuditLogItem {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, any> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
}

// ============================================
// USE CASE RESPONSES
// ============================================

export interface LogAuditResponseData {
  logged: boolean;
}

export type LogAuditResponse = IApiResponse<LogAuditResponseData>;

export interface GetAuditLogsByUserResponseData {
  auditLogs: AuditLogItem[];
}

export type GetAuditLogsByUserResponse = IApiResponse<GetAuditLogsByUserResponseData>;

export interface GetAuditLogsByEntityResponseData {
  auditLogs: AuditLogItem[];
}

export type GetAuditLogsByEntityResponse = IApiResponse<GetAuditLogsByEntityResponseData>;
