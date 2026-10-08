import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { ListFlaggedJobsUseCase } from "@/domain/job-risk/use-cases/list-flagged-jobs.usecase";
import { GetJobRiskUseCase } from "@/domain/job-risk/use-cases/get-job-risk.usecase";
import { ReviewJobRiskUseCase } from "@/domain/job-risk/use-cases/review-job-risk.usecase";
import { RecheckJobRiskUseCase } from "@/domain/job-risk/use-cases/recheck-job-risk.usecase";
import { GetRiskStatsUseCase } from "@/domain/job-risk/use-cases/get-risk-stats.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import {
  ListFlaggedJobsQueryDto,
  JobIdParamsDto,
  ReviewJobRiskDto,
} from "./dto/job-risk.dto";

@ApiTags("Job Risk")
@Controller("admin/jobs")
@UseGuards(BearerTokenGuard, RolesGuard)
@ApiBearerAuth()
export class JobRiskController {
  constructor(
    private readonly listFlaggedJobsUseCase: ListFlaggedJobsUseCase,
    private readonly getJobRiskUseCase: GetJobRiskUseCase,
    private readonly reviewJobRiskUseCase: ReviewJobRiskUseCase,
    private readonly recheckJobRiskUseCase: RecheckJobRiskUseCase,
    private readonly getRiskStatsUseCase: GetRiskStatsUseCase,
  ) {}

  @Get("flagged")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "List flagged jobs" })
  @ApiResponse({ status: HttpStatus.OK })
  async listFlagged(@Query() query: ListFlaggedJobsQueryDto) {
    return this.listFlaggedJobsUseCase.execute(query.page, query.limit);
  }

  @Get("risk-stats")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Get risk assessment statistics" })
  @ApiResponse({ status: HttpStatus.OK })
  async getStats() {
    return this.getRiskStatsUseCase.execute();
  }

  @Get(":jobId/risk")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiParam({ name: "jobId", description: "Job ID" })
  @ApiOperation({ summary: "Get risk assessment for a job" })
  @ApiResponse({ status: HttpStatus.OK })
  @ApiResponse({ status: HttpStatus.NOT_FOUND })
  async getRisk(@Param() params: JobIdParamsDto) {
    return this.getJobRiskUseCase.execute(params.jobId);
  }

  @Patch(":jobId/risk")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiParam({ name: "jobId", description: "Job ID" })
  @ApiOperation({ summary: "Review a job risk assessment" })
  @ApiResponse({ status: HttpStatus.OK })
  @ApiResponse({ status: HttpStatus.NOT_FOUND })
  async reviewRisk(
    @Param() params: JobIdParamsDto,
    @Body() body: ReviewJobRiskDto,
    @HttpUser() user: UserContext,
  ) {
    return this.reviewJobRiskUseCase.execute(params.jobId, {
      reviewedBy: user.userId,
      status: body.status,
      adminNote: body.adminNote,
    });
  }

  @Post(":jobId/risk/recheck")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiParam({ name: "jobId", description: "Job ID" })
  @ApiOperation({ summary: "Re-run risk engine on a job" })
  @ApiResponse({ status: HttpStatus.OK })
  @ApiResponse({ status: HttpStatus.NOT_FOUND })
  async recheckRisk(@Param() params: JobIdParamsDto) {
    return this.recheckJobRiskUseCase.execute(params.jobId);
  }
}
