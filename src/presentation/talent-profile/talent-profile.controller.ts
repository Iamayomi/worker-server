import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Body,
  Query,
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
import { SearchTalentsUseCase } from "@/domain/talent-profile/use-cases/search-talents.usecase";
import { ReachOutUseCase } from "@/domain/talent-profile/use-cases/reach-out.usecase";
import { SaveTalentSearchUseCase } from "@/domain/talent-profile/use-cases/save-talent-search.usecase";
import { TalentSavedSearchesUseCase } from "@/domain/talent-profile/use-cases/talent-saved-searches.usecase";
import { GetTalentSearchAnalyticsUseCase } from "@/domain/talent-profile/use-cases/get-talent-search-analytics.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import {
  HttpUserId,
  HttpUser,
  Public,
} from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UserRole } from "@/common";
import { Request } from "express";
import {
  UpdateTalentProfileDto,
  UpdateTalentProfileVisibilityDto,
  SearchTalentProfilesQueryDto,
  ReachOutDto,
  SaveTalentSearchDto,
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
    private readonly searchTalentsUseCase: SearchTalentsUseCase,
    private readonly reachOutUseCase: ReachOutUseCase,
    private readonly saveTalentSearchUseCase: SaveTalentSearchUseCase,
    private readonly talentSavedSearchesUseCase: TalentSavedSearchesUseCase,
    private readonly getTalentSearchAnalyticsUseCase: GetTalentSearchAnalyticsUseCase,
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

  @Get("user/:userId")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "userId", description: "User ID" })
  @ApiOperation({
    summary: "Get talent profile by user ID (admin only)",
    description:
      "Returns a talent profile by its owner's user ID. Restricted to admin roles.",
  })
  async getProfileByUserId(@Param("userId") userId: string) {
    return this.getTalentProfileUseCase.execute(userId);
  }

  @Get("search")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Search talent profiles",
    description:
      "Lets employers search public talent profiles by keyword, skills, country, employment type, work preference and experience. Requires the Pro plan.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Talent profiles retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.PAYMENT_REQUIRED,
    description: "Talent search requires the Pro plan",
  })
  async searchTalentProfiles(
    @Query() query: SearchTalentProfilesQueryDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.searchTalentsUseCase.execute(userId || "", {
      query: query.query,
      skills: query.skills,
      country: query.country,
      employmentType: query.employmentType,
      workPreference: query.workPreference,
      minYearsExperience: query.minYearsExperience,
      maxYearsExperience: query.maxYearsExperience,
      minSalary: query.minSalary,
      maxSalary: query.maxSalary,
      availableBefore: query.availableBefore,
      openToWorkOnly: query.openToWorkOnly,
      verifiedOnly: query.verifiedOnly,
      sort: query.sort,
      page: query.page,
      limit: query.limit,
    });
  }

  @Post(":id/outreach")
  @HttpCode(HttpStatus.CREATED)
  @ApiParam({ name: "id", description: "Talent profile ID" })
  @ApiOperation({
    summary: "Reach out to a talent (Pro+)",
    description:
      "Sends a structured interest message to a talent with a public profile. Monthly rate-limited by plan (Pro 50, Enterprise unlimited).",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Outreach sent successfully",
  })
  async reachOut(
    @Param("id") id: string,
    @Body() dto: ReachOutDto,
    @HttpUser() user: UserContext,
  ) {
    return this.reachOutUseCase.execute({
      talentProfileId: id,
      clientUserId: user.userId,
      roleTitle: dto.roleTitle,
      message: dto.message,
      salaryMin: dto.salaryMin,
      salaryMax: dto.salaryMax,
      salaryCurrency: dto.salaryCurrency,
      workPreference: dto.workPreference,
    });
  }

  @Post("searches")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Save a talent search (Pro+)",
    description:
      "Persists the employer's search criteria under a name. Matching new public profiles trigger an in-app notification.",
  })
  async saveSearch(
    @Body() dto: SaveTalentSearchDto,
    @HttpUser() user: UserContext,
  ) {
    const { name, ...criteria } = dto;
    return this.saveTalentSearchUseCase.execute(user.userId, name, criteria);
  }

  @Get("searches")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List saved talent searches" })
  async listSearches(@HttpUser() user: UserContext) {
    return this.talentSavedSearchesUseCase.list(user.userId);
  }

  @Post("searches/:id/run")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Saved search ID" })
  @ApiOperation({ summary: "Run a saved talent search" })
  async runSearch(
    @Param("id") id: string,
    @HttpUser() user: UserContext,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.talentSavedSearchesUseCase.run(
      user.userId,
      id,
      page ? parseInt(page, 10) || 1 : 1,
      limit ? parseInt(limit, 10) || 20 : 20,
    );
  }

  @Delete("searches/:id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Saved search ID" })
  @ApiOperation({ summary: "Delete a saved talent search" })
  async deleteSearch(@Param("id") id: string, @HttpUser() user: UserContext) {
    return this.talentSavedSearchesUseCase.remove(user.userId, id);
  }

  @Get("search-analytics")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Talent search analytics (Enterprise)",
    description:
      "Profiles viewed, outreach sent vs quota, and saved searches for the authenticated employer.",
  })
  async searchAnalytics(
    @HttpUser() user: UserContext,
    @Query("days") days?: string,
  ) {
    return this.getTalentSearchAnalyticsUseCase.execute(
      user.userId,
      days ? parseInt(days, 10) || 30 : 30,
    );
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
