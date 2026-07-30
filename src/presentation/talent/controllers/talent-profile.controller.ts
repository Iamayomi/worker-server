import {
  Controller,
  Get,
  Patch,
  Param,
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
import { GetTalentUseCase } from "@/domain/talent/use-cases/get-talent.usecase";
import { UpdateTalentUseCase } from "@/domain/talent/use-cases/update-talent.usecase";
import { GetPublicTalentUseCase } from "@/domain/talent/use-cases/get-public-talent.usecase";
import { GetTalentDashboardUseCase } from "@/domain/talent/use-cases/get-talent-dashboard.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public } from "@/common/decorators/auth.decorator";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UpdateTalentDto } from "../dto/talent.dto";

@ApiTags("Talent Profile")
@Controller("talent")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentProfileController {
  constructor(
    private readonly getTalentUseCase: GetTalentUseCase,
    private readonly updateTalentUseCase: UpdateTalentUseCase,
    private readonly getPublicTalentUseCase: GetPublicTalentUseCase,
    private readonly getTalentDashboardUseCase: GetTalentDashboardUseCase,
  ) {}

  @Public()
  @Get(":userId/profile")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get public talent profile",
    description:
      "Returns a publicly-visible talent profile by user ID. No authentication required.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Public talent profile retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async getPublicProfile(@Param("userId") userId: string) {
    return this.getPublicTalentUseCase.execute({ userId });
  }

  @Get("profile")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get my talent profile",
    description:
      "Returns the authenticated talent's full profile including all sub-resources.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Talent profile retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async getProfile(@HttpUser() user: UserContext) {
    return this.getTalentUseCase.execute({ userId: user.userId });
  }

  @Patch("profile")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update my talent profile",
    description: "Updates the authenticated talent's profile fields.",
  })
  @ApiBody({ type: UpdateTalentDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Talent profile updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async updateProfile(
    @Body() dto: UpdateTalentDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateTalentUseCase.execute({
      ...dto,
      userId: user.userId,
    });
  }

  @Get("dashboard")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get talent dashboard",
    description:
      "Returns aggregated dashboard data for the authenticated talent including profile completeness and application stats.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Talent dashboard retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async getDashboard(@HttpUser() user: UserContext) {
    return this.getTalentDashboardUseCase.execute({ userId: user.userId });
  }
}
