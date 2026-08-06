import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiBody,
  ApiResponse,
  ApiParam,
} from "@nestjs/swagger";
import { GetTalentProfileUseCase } from "@/domain/talent-profile/use-cases/get-talent-profile.usecase";
import { UpdateTalentProfileUseCase } from "@/domain/talent-profile/use-cases/update-talent-profile.usecase";
import { GetTalentProfileByIdUseCase } from "@/domain/talent-profile/use-cases/get-talent-profile-by-id.usecase";
import { UpdateTalentProfileVisibilityUseCase } from "@/domain/talent-profile/use-cases/update-talent-profile-visibility.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  HttpUserId,
  HttpUser,
  Public,
} from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Request } from "express";
import {
  UpdateTalentProfileDto,
  UpdateTalentProfileVisibilityDto,
} from "./dto/talent-profile.dto";

@ApiTags("Talent Profiles")
@Controller("talent-profiles")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentProfileController {
  constructor(
    private readonly getTalentProfileUseCase: GetTalentProfileUseCase,
    private readonly updateTalentProfileUseCase: UpdateTalentProfileUseCase,
    private readonly getTalentProfileByIdUseCase: GetTalentProfileByIdUseCase,
    private readonly updateTalentProfileVisibilityUseCase: UpdateTalentProfileVisibilityUseCase,
  ) {}

  @Get("me")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get my talent profile",
    description: "Returns the authenticated talent's own profile.",
  })
  async getMyProfile(@HttpUserId() userId: string | undefined) {
    return this.getTalentProfileUseCase.execute(userId || "");
  }

  @Patch("me")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update my talent profile",
    description:
      "Updates editable fields on the authenticated talent's profile.",
  })
  @ApiBody({ type: UpdateTalentProfileDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Talent profile updated successfully",
  })
  async updateMyProfile(
    @Body() dto: UpdateTalentProfileDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.updateTalentProfileUseCase.execute(dto, userId || "");
  }

  @Public()
  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Talent profile ID" })
  @ApiOperation({
    summary: "Get talent profile by ID",
    description:
      "Returns a public talent profile by profile ID, e.g. when a client reviews an application.",
  })
  async getProfileById(
    @Param("id") id: string,
    @HttpUserId() userId: string | undefined,
    @HttpUser() user: UserContext,
    @Req() req: Request,
  ) {
    return this.getTalentProfileByIdUseCase.execute(id, {
      userId,
      accountType: user?.accountType,
      ip_address: req.ip,
      user_agent: req.get("user-agent"),
    });
  }

  @Patch("visibility")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update talent profile visibility",
    description: `
    **Profile Visibility**

    Sets the talent profile's \`visibility\` to \`public\` or \`private\`.

    - \`public\`: Clients see the full profile when reviewing an application
    - \`private\`: Clients only see the candidate's name and title

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`404\`: Talent profile not found
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: UpdateTalentProfileVisibilityDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Talent profile visibility updated successfully",
  })
  async updateVisibility(
    @Body() dto: UpdateTalentProfileVisibilityDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.updateTalentProfileVisibilityUseCase.execute({
      userId: userId || "",
      visibility: dto.visibility,
    });
  }
}
