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
import { GetClientUseCase } from "@/domain/client/use-cases/get-client.usecase";
import { UpdateClientUseCase } from "@/domain/client/use-cases/update-client.usecase";
import { GetClientDashboardUseCase } from "@/domain/client/use-cases/get-client-dashboard.usecase";
import { InviteTeamMemberUseCase } from "@/domain/user/use-cases/invite-team-member.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { AccountType } from "@/common";
import { UpdateClientDto, ClientInviteTeamMemberDto } from "./dto/client.dto";

@ApiTags("Client Profile")
@Controller("client")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class ClientController {
  constructor(
    private readonly getClientUseCase: GetClientUseCase,
    private readonly updateClientUseCase: UpdateClientUseCase,
    private readonly getClientDashboardUseCase: GetClientDashboardUseCase,
    private readonly inviteTeamMemberUseCase: InviteTeamMemberUseCase,
  ) {}

  // =====================================
  // PROFILE
  // =====================================

  @Get("profile")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get my client profile",
    description:
      "Returns the authenticated client's full profile including company details and contact information.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Client profile retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Client profile not found",
  })
  async getProfile(@HttpUser() user: UserContext) {
    return this.getClientUseCase.execute({ userId: user.userId });
  }

  @Patch("profile")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update my client profile",
    description:
      "Updates the authenticated client's profile fields such as company name, industry, and contact details.",
  })
  @ApiBody({ type: UpdateClientDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Client profile updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Client profile not found",
  })
  async updateProfile(
    @Body() dto: UpdateClientDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateClientUseCase.execute({
      ...dto,
      userId: user.userId,
    });
  }

  @Get("dashboard")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get client dashboard",
    description:
      "Returns aggregated dashboard data for the authenticated client including job and applicant stats.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Client dashboard retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Client profile not found",
  })
  async getDashboard(@HttpUser() user: UserContext) {
    return this.getClientDashboardUseCase.execute({ userId: user.userId });
  }

  @Post("invite")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Invite a team member with temporary password",
    description:
      "Sends an invitation email to a new team member for the client organization. The invited user receives a temporary password to complete registration.",
  })
  @ApiBody({ type: ClientInviteTeamMemberDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Team member invited successfully",
  })
  async inviteTeamMember(
    @Body() dto: ClientInviteTeamMemberDto,
    @HttpUser() user: UserContext,
  ) {
    return this.inviteTeamMemberUseCase.execute({
      email: dto.email,
      role: dto.role,
      accountType: AccountType.CLIENT,
      invitedBy: user.userId,
    });
  }
}
