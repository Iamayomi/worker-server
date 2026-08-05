import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { GetReferralSummaryUseCase } from "@/domain/referral/use-cases/get-referral-summary.usecase";
import { ListAllReferralsUseCase } from "@/domain/referral/use-cases/list-all-referrals.usecase";
import { UpdateReferralStatusUseCase } from "@/domain/referral/use-cases/update-referral-status.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { HttpUserId } from "@/common/decorators/auth.decorator";
import {
  GetReferralSummaryDto,
  ListAllReferralsQueryDto,
  ReferralIdParamDto,
  UpdateReferralStatusBodyDto,
} from "@/presentation/referral/dto";

@ApiTags("Referrals")
@Controller("referral")
export class ReferralController {
  constructor(
    private readonly getReferralSummaryUseCase: GetReferralSummaryUseCase,
    private readonly listAllReferralsUseCase: ListAllReferralsUseCase,
    private readonly updateReferralStatusUseCase: UpdateReferralStatusUseCase,
  ) {}

  @Get("summary")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get referral summary",
    description: `
    **Referral Summary Flow**

    Returns the authenticated user's referral analytics: their referral code,
    share URL, referral counts by status, a 30-day time series, and the list
    of referred users.

    **Data:**
    - \`referral_code\`: The user's unique referral code
    - \`share_url\`: Link users can share (registration page with \`?ref=\` param)
    - \`totals\`: Referral counts grouped by status
    - \`time_series\`: Referral signups per day over the last 30 days
    - \`referred\`: List of referred users with account type and status

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`500\`: Internal server error
    `,
  })
  async getSummary(@HttpUserId() userId: string | undefined) {
    const dto: GetReferralSummaryDto = { userId: userId || "" };
    return this.getReferralSummaryUseCase.execute(dto);
  }

  @Get("admin/all")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List all referrals (admin)",
    description: `
    **Admin Referrals Flow**

    Returns every referral across all partners, joined with the partner's
    email. Supports filtering by status and a partial match on the partner
    email, plus pagination.

    **Data:**
    - \`referrals\`: Referral rows with partner info, referred email, status,
      commission, notes and created date
    - \`pagination\`: Current page, limit, total and total pages

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires super admin or admin role
    - \`500\`: Internal server error
    `,
  })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ["pending", "active", "completed", "cancelled"],
  })
  @ApiQuery({
    name: "accountType",
    required: false,
    enum: ["talent", "client", "admin"],
  })
  @ApiQuery({ name: "partnerEmail", required: false })
  @ApiQuery({ name: "page", required: false, example: 1 })
  @ApiQuery({ name: "limit", required: false, example: 20 })
  async listAll(@Query() query: ListAllReferralsQueryDto) {
    return this.listAllReferralsUseCase.execute(query);
  }

  @Patch("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Update a referral's status (super admin only)",
    description: `
    **Admin Referral Update Flow**

    Updates a referral's status (pending/active/completed/cancelled) and
    optionally appends a note. Restricted to super admins.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Requires super admin role
    - \`404\`: Referral not found
    - \`500\`: Internal server error
    `,
  })
  async updateStatus(
    @Param() params: ReferralIdParamDto,
    @Body() body: UpdateReferralStatusBodyDto,
  ) {
    return this.updateReferralStatusUseCase.execute(params.id, body);
  }
}
