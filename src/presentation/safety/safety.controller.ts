import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Request } from "express";
import { CreateReportUseCase } from "@/domain/safety/use-cases/create-report.usecase";
import { ListReportsUseCase } from "@/domain/safety/use-cases/list-reports.usecase";
import { ReviewReportUseCase } from "@/domain/safety/use-cases/review-report.usecase";
import { BlockUserUseCase } from "@/domain/safety/use-cases/block-user.usecase";
import { UnblockUserUseCase } from "@/domain/safety/use-cases/unblock-user.usecase";
import { ListBlockedUsersUseCase } from "@/domain/safety/use-cases/list-blocked-users.usecase";
import { ListAllBlocksUseCase } from "@/domain/safety/use-cases/list-all-blocks.usecase";
import { RemoveBlockUseCase } from "@/domain/safety/use-cases/remove-block.usecase";
import { ListAuditLogsUseCase } from "@/domain/safety/use-cases/list-audit-logs.usecase";
import { CreateContentReportUseCase } from "@/domain/safety/use-cases/create-content-report.usecase";
import { ListContentReportsUseCase } from "@/domain/safety/use-cases/list-content-reports.usecase";
import { ReviewContentReportUseCase } from "@/domain/safety/use-cases/review-content-report.usecase";
import { RecordAccountLinkUseCase } from "@/domain/safety/use-cases/record-account-link.usecase";
import { DetectDuplicateAccountsUseCase } from "@/domain/safety/use-cases/detect-duplicate-accounts.usecase";
import { MergeAccountsUseCase } from "@/domain/safety/use-cases/merge-accounts.usecase";
import { RecordFraudSignalUseCase } from "@/domain/safety/use-cases/record-fraud-signal.usecase";
import { ListFraudSignalsUseCase } from "@/domain/safety/use-cases/list-fraud-signals.usecase";
import { ReviewFraudSignalUseCase } from "@/domain/safety/use-cases/review-fraud-signal.usecase";
import { GetFraudRiskScoreUseCase } from "@/domain/safety/use-cases/get-fraud-risk-score.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import {
  BlockedIdParamDto,
  BlockIdParamDto,
  BlockUserBodyDto,
  ContentReportIdParamDto,
  CreateContentReportBodyDto,
  CreateReportBodyDto,
  DetectDuplicatesQueryDto,
  FraudSignalIdParamDto,
  ListAuditLogsQueryDto,
  ListBlocksQueryDto,
  ListContentReportsQueryDto,
  ListFraudSignalsQueryDto,
  ListReportsQueryDto,
  MergeAccountsBodyDto,
  RecordAccountLinkBodyDto,
  RecordFraudSignalBodyDto,
  ReportIdParamDto,
  ReviewContentReportBodyDto,
  ReviewFraudSignalBodyDto,
  ReviewReportBodyDto,
  UserIdParamDto,
} from "./dto";

@ApiTags("Trust & Safety")
@Controller("safety")
export class SafetyController {
  constructor(
    private readonly createReportUseCase: CreateReportUseCase,
    private readonly listReportsUseCase: ListReportsUseCase,
    private readonly reviewReportUseCase: ReviewReportUseCase,
    private readonly blockUserUseCase: BlockUserUseCase,
    private readonly unblockUserUseCase: UnblockUserUseCase,
    private readonly listBlockedUsersUseCase: ListBlockedUsersUseCase,
    private readonly listAllBlocksUseCase: ListAllBlocksUseCase,
    private readonly removeBlockUseCase: RemoveBlockUseCase,
    private readonly listAuditLogsUseCase: ListAuditLogsUseCase,
    private readonly createContentReportUseCase: CreateContentReportUseCase,
    private readonly listContentReportsUseCase: ListContentReportsUseCase,
    private readonly reviewContentReportUseCase: ReviewContentReportUseCase,
    private readonly recordAccountLinkUseCase: RecordAccountLinkUseCase,
    private readonly detectDuplicateAccountsUseCase: DetectDuplicateAccountsUseCase,
    private readonly mergeAccountsUseCase: MergeAccountsUseCase,
    private readonly recordFraudSignalUseCase: RecordFraudSignalUseCase,
    private readonly listFraudSignalsUseCase: ListFraudSignalsUseCase,
    private readonly reviewFraudSignalUseCase: ReviewFraudSignalUseCase,
    private readonly getFraudRiskScoreUseCase: GetFraudRiskScoreUseCase,
  ) {}

  @Post("reports")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Report a user",
    description: `
    **Report User Flow**

    Lets an authenticated user file a report against another user for a
    specific reason (spam, harassment, scam, inappropriate content, other)
    with an optional description.

    - A user cannot report themselves.
    - Duplicate open reports against the same user are rejected.
    - Reports are queued for admin review.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`400\`: Reporting yourself, or invalid reason
    - \`404\`: Reported user not found
    - \`409\`: An open report already exists for this user
    - \`500\`: Internal server error
    `,
  })
  async reportUser(@Req() req: Request, @Body() body: CreateReportBodyDto) {
    return this.createReportUseCase.execute({
      reporterId: req.user.userId,
      reportedId: body.reportedId,
      reason: body.reason,
      description: body.description,
    });
  }

  @Get("reports")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List user reports (admin)",
    description: `
    **Report Review Flow**

    Returns all user reports with reporter/reported emails, paginated and
    filterable by status, reason, action and email.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`500\`: Internal server error
    `,
  })
  async listReports(@Query() query: ListReportsQueryDto) {
    return this.listReportsUseCase.execute({
      status: query.status,
      reason: query.reason,
      action: query.action,
      reportedEmail: query.reportedEmail,
      reporterEmail: query.reporterEmail,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Patch("reports/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Review a report (admin)",
    description: `
    **Report Resolution Flow**

    Admins review a report and resolve or dismiss it. Resolving with an
    action applies it to the reported user:

    - \`warning\`: Records a formal warning (no status change)
    - \`suspension\`: Suspends the reported account
    - \`ban\`: Blocks the reported account

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`404\`: Report not found
    - \`500\`: Internal server error
    `,
  })
  async reviewReport(
    @Req() req: Request,
    @Param() params: ReportIdParamDto,
    @Body() body: ReviewReportBodyDto,
  ) {
    return this.reviewReportUseCase.execute({
      reportId: params.id,
      adminId: req.user.userId,
      status: body.status,
      action: body.action,
      adminNote: body.adminNote,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }

  @Post("blocks")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Block a user",
    description: `
    **Block User Flow**

    Blocks a specific user from contacting the authenticated user. Blocked
    users cannot start conversations or send messages to the blocker.

    - A user cannot block themselves.
    - Blocking is idempotent (re-blocking returns the existing block).

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`400\`: Blocking yourself
    - \`404\`: Blocked user not found
    - \`500\`: Internal server error
    `,
  })
  async blockUser(@Req() req: Request, @Body() body: BlockUserBodyDto) {
    return this.blockUserUseCase.execute({
      blockerId: req.user.userId,
      blockedId: body.blockedId,
      reason: body.reason,
    });
  }

  @Delete("blocks/:blockedId")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Unblock a user",
    description: `
    **Unblock Flow**

    Removes a block the authenticated user placed on another user.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`404\`: No block exists between these users
    - \`500\`: Internal server error
    `,
  })
  async unblockUser(@Req() req: Request, @Param() params: BlockedIdParamDto) {
    return this.unblockUserUseCase.execute({
      blockerId: req.user.userId,
      blockedId: params.blockedId,
    });
  }

  @Get("blocks")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List users I blocked",
    description: `
    **Blocked Users Flow**

    Returns the users the authenticated user has blocked, paginated.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`500\`: Internal server error
    `,
  })
  async listBlocked(@Req() req: Request, @Query() query: ListBlocksQueryDto) {
    return this.listBlockedUsersUseCase.execute({
      userId: req.user.userId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Get("blocks/admin")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List all user blocks (admin)",
    description: `
    **Admin Block Management**

    Returns every user block with both user emails, paginated and filterable
    by blocker or blocked email.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`500\`: Internal server error
    `,
  })
  async listAllBlocks(@Query() query: ListBlocksQueryDto) {
    return this.listAllBlocksUseCase.execute({
      blockerEmail: query.blockerEmail,
      blockedEmail: query.blockedEmail,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Delete("blocks/admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Remove a block (admin)",
    description: `
    **Admin Unblock Flow**

    Removes any block across the platform by block id.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`404\`: Block not found
    - \`500\`: Internal server error
    `,
  })
  async removeBlock(@Req() req: Request, @Param() params: BlockIdParamDto) {
    return this.removeBlockUseCase.execute({
      blockId: params.id,
      adminId: req.user.userId,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }

  // ============================================
  // AUDIT LOGS
  // ============================================

  @Get("audit-logs")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List audit logs (admin)",
    description: `
    **Audit Trail**

    Returns paginated security and admin-action logs, filterable by actor,
    action, target type, severity and date range.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`500\`: Internal server error
    `,
  })
  async listAuditLogs(@Query() query: ListAuditLogsQueryDto) {
    return this.listAuditLogsUseCase.execute({
      actorId: query.actorId,
      action: query.action,
      targetType: query.targetType,
      severity: query.severity,
      actorEmail: query.actorEmail,
      from: query.from,
      to: query.to,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  // ============================================
  // CONTENT MODERATION
  // ============================================

  @Post("content-reports")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Report content",
    description: `
    **Report Content Flow**

    Lets an authenticated user report a post, page or message for violating
    content guidelines.

    - Duplicate open reports against the same content are rejected.
    - Reports are queued for moderation review.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`404\`: Content not found
    - \`409\`: An open report already exists for this content
    - \`500\`: Internal server error
    `,
  })
  async reportContent(
    @Req() req: Request,
    @Body() body: CreateContentReportBodyDto,
  ) {
    return this.createContentReportUseCase.execute({
      reporterId: req.user.userId,
      targetType: body.targetType,
      targetId: body.targetId,
      reason: body.reason,
      description: body.description,
    });
  }

  @Get("content-reports")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List content reports (admin)",
    description: `
    **Moderation Queue**

    Returns all content reports, paginated and filterable by status, target
    type, reason and reporter email.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`500\`: Internal server error
    `,
  })
  async listContentReports(@Query() query: ListContentReportsQueryDto) {
    return this.listContentReportsUseCase.execute({
      status: query.status,
      targetType: query.targetType,
      reason: query.reason,
      reporterEmail: query.reporterEmail,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Patch("content-reports/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Review a content report (admin)",
    description: `
    **Moderation Resolution**

    Admins review a content report and resolve or dismiss it. Resolving with
    the \`removed\` action soft-deletes the reported content.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`404\`: Report not found
    - \`500\`: Internal server error
    `,
  })
  async reviewContentReport(
    @Req() req: Request,
    @Param() params: ContentReportIdParamDto,
    @Body() body: ReviewContentReportBodyDto,
  ) {
    return this.reviewContentReportUseCase.execute({
      reportId: params.id,
      adminId: req.user.userId,
      status: body.status,
      action: body.action,
      adminNote: body.adminNote,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }

  // ============================================
  // DUPLICATE ACCOUNT DETECTION
  // ============================================

  @Post("account-links")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Record an account fingerprint",
    description: `
    **Account Fingerprint**

    Records a device, IP, phone or email fingerprint for the authenticated
    user. Used to detect duplicate or fraudulent accounts.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`500\`: Internal server error
    `,
  })
  async recordAccountLink(
    @Req() req: Request,
    @Body() body: RecordAccountLinkBodyDto,
  ) {
    return this.recordAccountLinkUseCase.execute({
      userId: req.user.userId,
      linkType: body.linkType,
      linkValue: body.linkValue,
    });
  }

  @Get("duplicates")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Detect duplicate accounts (admin)",
    description: `
    **Duplicate Detection**

    Returns groups of accounts sharing an email, phone, device or IP
    fingerprint so admins can identify and merge duplicates.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`500\`: Internal server error
    `,
  })
  async detectDuplicates(@Query() query: DetectDuplicatesQueryDto) {
    return this.detectDuplicateAccountsUseCase.execute({
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    });
  }

  @Post("duplicates/merge")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Merge duplicate accounts (admin)",
    description: `
    **Account Merge**

    Merges a duplicate account into a primary account. Fingerprint links are
    re-assigned to the primary and the duplicate account is blocked.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`404\`: Account not found
    - \`500\`: Internal server error
    `,
  })
  async mergeAccounts(@Req() req: Request, @Body() body: MergeAccountsBodyDto) {
    return this.mergeAccountsUseCase.execute({
      primaryUserId: body.primaryUserId,
      duplicateUserId: body.duplicateUserId,
      adminId: req.user.userId,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }

  // ============================================
  // FRAUD DETECTION
  // ============================================

  @Post("fraud-signals")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Record a fraud signal (admin)",
    description: `
    **Fraud Signal**

    Manually records a suspicious-activity signal against a user and returns
    the user's updated risk score.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`404\`: User not found
    - \`500\`: Internal server error
    `,
  })
  async recordFraudSignal(
    @Req() req: Request,
    @Body() body: RecordFraudSignalBodyDto,
  ) {
    return this.recordFraudSignalUseCase.execute({
      userId: body.userId,
      signalType: body.signalType,
      severity: body.severity,
      description: body.description,
      metadata: body.metadata,
      ipAddress: req.ip,
      deviceInfo: req.headers["user-agent"],
    });
  }

  @Get("fraud-signals")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List fraud signals (admin)",
    description: `
    **Fraud Queue**

    Returns all fraud signals, paginated and filterable by status, severity,
    signal type and user.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`500\`: Internal server error
    `,
  })
  async listFraudSignals(@Query() query: ListFraudSignalsQueryDto) {
    return this.listFraudSignalsUseCase.execute({
      status: query.status,
      severity: query.severity,
      signalType: query.signalType,
      userId: query.userId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Get("fraud-signals/risk/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get a user's fraud risk score (admin)",
    description: `
    **Risk Score**

    Computes a weighted risk score for a user from their open fraud signals.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`404\`: User not found
    - \`500\`: Internal server error
    `,
  })
  async getFraudRiskScore(@Param() params: UserIdParamDto) {
    return this.getFraudRiskScoreUseCase.execute({ userId: params.id });
  }

  @Patch("fraud-signals/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Review a fraud signal (admin)",
    description: `
    **Fraud Review**

    Admins review a fraud signal and mark it reviewed or dismissed. The
    review is recorded in the audit trail.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires admin role
    - \`404\`: Fraud signal not found
    - \`500\`: Internal server error
    `,
  })
  async reviewFraudSignal(
    @Req() req: Request,
    @Param() params: FraudSignalIdParamDto,
    @Body() body: ReviewFraudSignalBodyDto,
  ) {
    return this.reviewFraudSignalUseCase.execute({
      signalId: params.id,
      adminId: req.user.userId,
      status: body.status,
      adminNote: body.adminNote,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  }
}
