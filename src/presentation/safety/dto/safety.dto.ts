import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  IsEnum,
  MaxLength,
  IsObject,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  AccountLinkType,
  AuditAction,
  AuditSeverity,
  AuditTargetType,
  ContentType,
  FraudSeverity,
  FraudSignalStatus,
  FraudSignalType,
  ModerationAction,
  ModerationStatus,
  ReportAction,
  ReportReason,
  ReportStatus,
} from "@/common";

export class CreateReportBodyDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  reportedId!: string;

  @ApiProperty({ enum: ReportReason })
  @IsEnum(ReportReason)
  @IsNotEmpty()
  reason!: ReportReason;

  @ApiPropertyOptional({ example: "They kept sending spam job links." })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}

export class ListReportsQueryDto {
  @ApiPropertyOptional({ enum: ReportStatus })
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;

  @ApiPropertyOptional({ enum: ReportReason })
  @IsOptional()
  @IsEnum(ReportReason)
  reason?: ReportReason;

  @ApiPropertyOptional({ enum: ReportAction })
  @IsOptional()
  @IsEnum(ReportAction)
  action?: ReportAction;

  @ApiPropertyOptional({ example: "user@example.com" })
  @IsOptional()
  @IsString()
  reportedEmail?: string;

  @ApiPropertyOptional({ example: "reporter@example.com" })
  @IsOptional()
  @IsString()
  reporterEmail?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ReportIdParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class ReviewReportBodyDto {
  @ApiProperty({ enum: ReportStatus })
  @IsEnum(ReportStatus)
  @IsNotEmpty()
  status!: ReportStatus;

  @ApiPropertyOptional({ enum: ReportAction })
  @IsOptional()
  @IsEnum(ReportAction)
  action?: ReportAction;

  @ApiPropertyOptional({ example: "Suspended for repeated harassment." })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNote?: string;
}

export class BlockUserBodyDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  blockedId!: string;

  @ApiPropertyOptional({ example: "Harassing messages" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}

export class BlockedIdParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  blockedId!: string;
}

export class BlockIdParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class ListBlocksQueryDto {
  @ApiPropertyOptional({ example: "blocker@example.com" })
  @IsOptional()
  @IsString()
  blockerEmail?: string;

  @ApiPropertyOptional({ example: "blocked@example.com" })
  @IsOptional()
  @IsString()
  blockedEmail?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

// ============================================
// AUDIT LOGS
// ============================================

export class ListAuditLogsQueryDto {
  @ApiPropertyOptional({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  actorId?: string;

  @ApiPropertyOptional({ enum: AuditAction })
  @IsOptional()
  @IsEnum(AuditAction)
  action?: AuditAction;

  @ApiPropertyOptional({ enum: AuditTargetType })
  @IsOptional()
  @IsEnum(AuditTargetType)
  targetType?: AuditTargetType;

  @ApiPropertyOptional({ enum: AuditSeverity })
  @IsOptional()
  @IsEnum(AuditSeverity)
  severity?: AuditSeverity;

  @ApiPropertyOptional({ example: "admin@example.com" })
  @IsOptional()
  @IsString()
  actorEmail?: string;

  @ApiPropertyOptional({ example: "2026-08-01" })
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional({ example: "2026-08-06" })
  @IsOptional()
  @IsString()
  to?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

// ============================================
// CONTENT MODERATION
// ============================================

export class CreateContentReportBodyDto {
  @ApiProperty({ enum: ContentType })
  @IsEnum(ContentType)
  @IsNotEmpty()
  targetType!: ContentType;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  targetId!: string;

  @ApiProperty({ example: "Spam" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  reason!: string;

  @ApiPropertyOptional({ example: "This post contains misleading job links." })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}

export class ContentReportIdParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class ListContentReportsQueryDto {
  @ApiPropertyOptional({ enum: ModerationStatus })
  @IsOptional()
  @IsEnum(ModerationStatus)
  status?: ModerationStatus;

  @ApiPropertyOptional({ enum: ContentType })
  @IsOptional()
  @IsEnum(ContentType)
  targetType?: ContentType;

  @ApiPropertyOptional({ example: "spam" })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ example: "reporter@example.com" })
  @IsOptional()
  @IsString()
  reporterEmail?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ReviewContentReportBodyDto {
  @ApiProperty({ enum: ModerationStatus })
  @IsEnum(ModerationStatus)
  @IsNotEmpty()
  status!: ModerationStatus;

  @ApiPropertyOptional({ enum: ModerationAction })
  @IsOptional()
  @IsEnum(ModerationAction)
  action?: ModerationAction;

  @ApiPropertyOptional({ example: "Removed for violating guidelines." })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNote?: string;
}

// ============================================
// DUPLICATE ACCOUNT DETECTION
// ============================================

export class DetectDuplicatesQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class MergeAccountsBodyDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  primaryUserId!: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  duplicateUserId!: string;
}

export class RecordAccountLinkBodyDto {
  @ApiProperty({ enum: AccountLinkType })
  @IsEnum(AccountLinkType)
  @IsNotEmpty()
  linkType!: AccountLinkType;

  @ApiProperty({ example: "127.0.0.1" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  linkValue!: string;
}

// ============================================
// FRAUD DETECTION
// ============================================

export class FraudSignalIdParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class UserIdParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class RecordFraudSignalBodyDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({ enum: FraudSignalType })
  @IsEnum(FraudSignalType)
  @IsNotEmpty()
  signalType!: FraudSignalType;

  @ApiPropertyOptional({ enum: FraudSeverity })
  @IsOptional()
  @IsEnum(FraudSeverity)
  severity?: FraudSeverity;

  @ApiPropertyOptional({ example: "Rapid bulk job applications detected." })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class ListFraudSignalsQueryDto {
  @ApiPropertyOptional({ enum: FraudSignalStatus })
  @IsOptional()
  @IsEnum(FraudSignalStatus)
  status?: FraudSignalStatus;

  @ApiPropertyOptional({ enum: FraudSeverity })
  @IsOptional()
  @IsEnum(FraudSeverity)
  severity?: FraudSeverity;

  @ApiPropertyOptional({ enum: FraudSignalType })
  @IsOptional()
  @IsEnum(FraudSignalType)
  signalType?: FraudSignalType;

  @ApiPropertyOptional({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ReviewFraudSignalBodyDto {
  @ApiProperty({ enum: FraudSignalStatus })
  @IsEnum(FraudSignalStatus)
  @IsNotEmpty()
  status!: FraudSignalStatus;

  @ApiPropertyOptional({ example: "Confirmed as false positive." })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNote?: string;
}
