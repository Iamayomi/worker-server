import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Request } from "express";
import { RecordAnalyticsEventUseCase } from "@/domain/analytics/use-cases/record-analytics-event.usecase";
import { GetTalentAnalyticsUseCase } from "@/domain/analytics/use-cases/get-talent-analytics.usecase";
import { GetClientAnalyticsUseCase } from "@/domain/analytics/use-cases/get-client-analytics.usecase";
import { CreateHireRatingUseCase } from "@/domain/analytics/use-cases/create-hire-rating.usecase";
import { GetAnalyticsPreferencesUseCase } from "@/domain/analytics/use-cases/get-analytics-preferences.usecase";
import { UpdateAnalyticsPreferencesUseCase } from "@/domain/analytics/use-cases/update-analytics-preferences.usecase";
import { GetSalaryBenchmarkUseCase } from "@/domain/analytics/use-cases/get-salary-benchmark.usecase";
import { EmploymentType, WorkPreference } from "@/common";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  AnalyticsQueryDto,
  CreateHireRatingDto,
  RecordAnalyticsEventDto,
  UpdateAnalyticsPreferencesDto,
} from "./dto";

@ApiTags("Analytics")
@Controller("analytics")
export class AnalyticsController {
  constructor(
    private readonly recordAnalyticsEventUseCase: RecordAnalyticsEventUseCase,
    private readonly getTalentAnalyticsUseCase: GetTalentAnalyticsUseCase,
    private readonly getClientAnalyticsUseCase: GetClientAnalyticsUseCase,
    private readonly createHireRatingUseCase: CreateHireRatingUseCase,
    private readonly getAnalyticsPreferencesUseCase: GetAnalyticsPreferencesUseCase,
    private readonly updateAnalyticsPreferencesUseCase: UpdateAnalyticsPreferencesUseCase,
    private readonly getSalaryBenchmarkUseCase: GetSalaryBenchmarkUseCase,
  ) {}

  @Post("events")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Record an analytics event",
    description: `
    Records a view event (profile view, resume download or job view).
    Fire-and-forget tracking endpoint used by the web clients.

    - Self-views (owning your own profile/job) are ignored.
    - Duplicate events from the same actor within an hour are ignored.
    - Works anonymously or with an optional bearer token.
    `,
  })
  async recordEvent(
    @Body() body: RecordAnalyticsEventDto,
    @HttpUser() user: UserContext | undefined,
    @Req() req: Request,
  ) {
    return this.recordAnalyticsEventUseCase.execute({
      event_type: body.eventType,
      target_type: body.targetType,
      target_id: body.targetId,
      actor: user?.userId
        ? { userId: user.userId, accountType: user.accountType }
        : null,
      ip_address: req.ip,
      user_agent: req.get("user-agent"),
    });
  }

  @Get("talent")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Talent analytics",
    description: `
    Returns profile views, resume downloads, job matches, applications and
    interview/response rates for the authenticated talent, with platform
    averages for benchmarking.
    `,
  })
  async talentAnalytics(
    @Query() query: AnalyticsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.getTalentAnalyticsUseCase.execute({
      userId: user.userId,
      days: query.days,
    });
  }

  @Get("client")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Client analytics",
    description: `
    Returns job views, application rate, hiring funnel, time-to-hire,
    cost-per-hire and quality-of-hire for the authenticated client.
    `,
  })
  async clientAnalytics(
    @Query() query: AnalyticsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.getClientAnalyticsUseCase.execute({
      userId: user.userId,
      days: query.days,
    });
  }

  @Post("hire-ratings")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Rate a hire (quality of hire)",
    description: `
    Lets a client rate an accepted application from 1–5 with an optional
    review. Only the client that owns the application's job can rate, and
    each application can only be rated once.
    `,
  })
  async createHireRating(
    @Body() body: CreateHireRatingDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createHireRatingUseCase.execute({
      applicationId: body.applicationId,
      clientUserId: user.userId,
      rating: body.rating,
      review: body.review,
    });
  }

  @Get("preferences")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get analytics preferences",
    description: "Returns the current weekly email opt-in state.",
  })
  async getPreferences(@HttpUser() user: UserContext) {
    return this.getAnalyticsPreferencesUseCase.execute({ userId: user.userId });
  }

  @Patch("preferences")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update analytics preferences",
    description: "Toggles the weekly analytics summary email opt-in.",
  })
  async updatePreferences(
    @Body() body: UpdateAnalyticsPreferencesDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateAnalyticsPreferencesUseCase.execute({
      userId: user.userId,
      weeklyEmailOptIn: body.weeklyEmailOptIn,
    });
  }

  @Get("salary-benchmark")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get salary benchmark for a skill",
    description: `
    Returns market pay percentiles (p25, p50, p75, avg, min, max) for a
    specific skill, optionally filtered by location, country, employment type,
    and work preference. Based on published job postings with salary ranges.
    
    Useful for:
    - Talent: Negotiating offers, setting salary expectations
    - Clients: Pricing job posts competitively
    `,
  })
  async salaryBenchmark(
    @Query("skill") skill: string,
    @Query("location") location?: string,
    @Query("country") country?: string,
    @Query("employmentType") employmentType?: EmploymentType,
    @Query("workPreference") workPreference?: WorkPreference,
  ) {
    if (!skill?.trim()) {
      return this.getSalaryBenchmarkUseCase.execute({ skill: "" });
    }
    return this.getSalaryBenchmarkUseCase.execute({
      skill: skill.trim(),
      location: location?.trim(),
      country: country?.trim(),
      employmentType,
      workPreference,
    });
  }
}
