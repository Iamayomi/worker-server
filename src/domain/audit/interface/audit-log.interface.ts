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
// USE CASE RESPONSE DATA
// ============================================

export interface LogAuditData {
  logged: boolean;
}

export interface GetAuditLogsByUserData {
  auditLogs: AuditLogItem[];
}

export interface GetAuditLogsByEntityData {
  auditLogs: AuditLogItem[];
}
