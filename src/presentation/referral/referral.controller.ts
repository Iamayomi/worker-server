import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { GetReferralSummaryUseCase } from "@/domain/referral/use-cases/get-referral-summary.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUserId } from "@/common/decorators/auth.decorator";
import { GetReferralSummaryDto } from "@/presentation/referral/dto";

@ApiTags("Referrals")
@Controller("referral")
export class ReferralController {
  constructor(
    private readonly getReferralSummaryUseCase: GetReferralSummaryUseCase,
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
}
