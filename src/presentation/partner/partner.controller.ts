import {
  Controller,
  Get,
  Patch,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiBody,
} from "@nestjs/swagger";
import { GetPartnerUseCase } from "@/domain/partner/use-cases/get-partner.usecase";
import { UpdatePartnerUseCase } from "@/domain/partner/use-cases/update-partner.usecase";
import { GetPartnerDashboardUseCase } from "@/domain/partner/use-cases/get-partner-dashboard.usecase";
import { InviteTeamMemberUseCase } from "@/domain/user/use-cases/invite-team-member.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { AccountType } from "@/common";
import { UpdatePartnerDto, PartnerInviteTeamMemberDto } from "./dto/partner.dto";

@ApiTags("Partner Profile")
@Controller("partner")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class PartnerController {
  constructor(
    private readonly getPartnerUseCase: GetPartnerUseCase,
    private readonly updatePartnerUseCase: UpdatePartnerUseCase,
    private readonly getPartnerDashboardUseCase: GetPartnerDashboardUseCase,
    private readonly inviteTeamMemberUseCase: InviteTeamMemberUseCase,
  ) {}

  // =====================================
  // PROFILE
  // =====================================

  @Get("profile")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get my partner profile",
    description:
      "Returns the authenticated partner's full profile including organization details and contact information.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Partner profile retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Partner profile not found",
  })
  async getProfile(@HttpUser() user: UserContext) {
    return this.getPartnerUseCase.execute({ userId: user.userId });
  }

  @Patch("profile")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update my partner profile",
    description:
      "Updates the authenticated partner's profile fields such as organization name, partner type, and contact details.",
  })
  @ApiBody({ type: UpdatePartnerDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Partner profile updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Partner profile not found",
  })
  async updateProfile(
    @Body() dto: UpdatePartnerDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updatePartnerUseCase.execute({
      ...dto,
      userId: user.userId,
    });
  }

  @Get("dashboard")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get partner dashboard",
    description:
      "Returns aggregated dashboard data for the authenticated partner including referral and earnings stats.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Partner dashboard retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Partner profile not found",
  })
  async getDashboard(@HttpUser() user: UserContext) {
    return this.getPartnerDashboardUseCase.execute({ userId: user.userId });
  }

  @Post("invite")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Invite a team member with temporary password",
    description:
      "Sends an invitation email to a new team member for the partner organization. The invited user receives a temporary password to complete registration.",
  })
  @ApiBody({ type: PartnerInviteTeamMemberDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Team member invited successfully",
  })
  async inviteTeamMember(
    @Body() dto: PartnerInviteTeamMemberDto,
    @HttpUser() user: UserContext,
  ) {
    return this.inviteTeamMemberUseCase.execute({
      email: dto.email,
      role: dto.role,
      accountType: AccountType.PARTNER,
      invitedBy: user.userId,
    });
  }
}
