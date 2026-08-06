import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from "@nestjs/common";
import { Request } from "express";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiBody,
} from "@nestjs/swagger";
import { CreateJobUseCase } from "@/domain/jobs/use-cases/create-job.usecase";
import { UpdateJobUseCase } from "@/domain/jobs/use-cases/update-job.usecase";
import { DeleteJobUseCase } from "@/domain/jobs/use-cases/delete-job.usecase";
import { GetJobUseCase } from "@/domain/jobs/use-cases/get-job.usecase";
import { GetJobBySlugUseCase } from "@/domain/jobs/use-cases/get-job-by-slug.usecase";
import { ListJobsUseCase } from "@/domain/jobs/use-cases/list-jobs.usecase";
import { ListMyJobsUseCase } from "@/domain/jobs/use-cases/list-my-jobs.usecase";
import { RecommendJobsUseCase } from "@/domain/jobs/use-cases/recommend-jobs.usecase";
import { GetJobAnalyticsUseCase } from "@/domain/jobs/use-cases/get-job-analytics.usecase";
import { ListAllJobsUseCase } from "@/domain/jobs/use-cases/list-all-jobs.usecase";
import { GetJobAdminUseCase } from "@/domain/jobs/use-cases/get-job-admin.usecase";
import { DeleteJobAdminUseCase } from "@/domain/jobs/use-cases/delete-job-admin.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { Public } from "@/common/decorators/auth.decorator";
import { HttpUser, HttpUserId } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  CreateJobDto,
  UpdateJobDto,
  JobIdParamsDto,
  JobSlugParamsDto,
  ListJobsQueryDto,
  ListMyJobsQueryDto,
  ListAllJobsQueryDto,
  JobAnalyticsQueryDto,
} from "./dto/job.dto";

@ApiTags("Jobs")
@Controller("jobs")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class JobsController {
  constructor(
    private readonly createJobUseCase: CreateJobUseCase,
    private readonly updateJobUseCase: UpdateJobUseCase,
    private readonly deleteJobUseCase: DeleteJobUseCase,
    private readonly getJobUseCase: GetJobUseCase,
    private readonly getJobBySlugUseCase: GetJobBySlugUseCase,
    private readonly listJobsUseCase: ListJobsUseCase,
    private readonly listMyJobsUseCase: ListMyJobsUseCase,
    private readonly recommendJobsUseCase: RecommendJobsUseCase,
    private readonly getJobAnalyticsUseCase: GetJobAnalyticsUseCase,
    private readonly listAllJobsUseCase: ListAllJobsUseCase,
    private readonly getJobAdminUseCase: GetJobAdminUseCase,
    private readonly deleteJobAdminUseCase: DeleteJobAdminUseCase,
  ) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List published jobs",
    description:
      "Returns published job listings with optional filters. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Jobs retrieved successfully",
  })
  async listJobs(@Query() query: ListJobsQueryDto) {
    return this.listJobsUseCase.execute(query);
  }

  @Get("mine")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List my jobs (client)",
    description:
      "Lists all jobs posted by the authenticated client across every status.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Jobs retrieved successfully",
  })
  async listMyJobs(
    @Query() query: ListMyJobsQueryDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.listMyJobsUseCase.execute({ userId: userId || "", ...query });
  }

  @Get("recommendations")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get job recommendations based on talent profile",
    description:
      "Returns published jobs scored against the authenticated talent's skills, experience, and preferences.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job recommendations retrieved successfully",
  })
  async recommendJobs(
    @Query() query: ListJobsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.recommendJobsUseCase.execute({
      userId: user.userId,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get("analytics")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get job analytics (client)",
    description:
      "Returns the authenticated client's job and application statistics, including totals, breakdowns by status, and a daily application chart.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job analytics retrieved successfully",
  })
  async getJobAnalytics(
    @Query() query: JobAnalyticsQueryDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.getJobAnalyticsUseCase.execute({
      userId: userId || "",
      days: query.days,
      status: query.status,
      scope: query.scope,
    });
  }

  @Get("admin/all")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List all jobs (admin)",
    description:
      "Returns every job across all clients with company, owner email and application count. Supports search, status filter and pagination.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Jobs retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Requires super admin or admin role",
  })
  async listAllJobs(@Query() query: ListAllJobsQueryDto) {
    return this.listAllJobsUseCase.execute(query);
  }

  @Get("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get a job (admin)",
    description: "Retrieves a single job listing regardless of status.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job not found",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Requires super admin or admin role",
  })
  async getJobAdmin(@Param() params: JobIdParamsDto) {
    return this.getJobAdminUseCase.execute({ id: params.id });
  }

  @Delete("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Delete a job (admin)",
    description: "Soft-deletes any job listing regardless of owner.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job not found",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Requires super admin or admin role",
  })
  async deleteJobAdmin(@Param() params: JobIdParamsDto) {
    return this.deleteJobAdminUseCase.execute({ id: params.id });
  }

  @Public()
  @Get("by-slug/:slug")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get job by slug",
    description:
      "Retrieves a single published job listing by its URL slug. Non-published jobs are only returned to the client that owns them. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job not found",
  })
  async getJobBySlug(
    @Param() params: JobSlugParamsDto,
    @HttpUserId() userId: string | undefined,
    @HttpUser() user: UserContext,
    @Req() req: Request,
  ) {
    return this.getJobBySlugUseCase.execute({
      slug: params.slug,
      userId,
      viewer: {
        accountType: user?.accountType,
        ip_address: req.ip,
        user_agent: req.get("user-agent"),
      },
    });
  }

  @Public()
  @Get(":id")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get job by ID",
    description:
      "Retrieves a single published job listing by its unique identifier. Non-published jobs are only returned to the client that owns them. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job not found",
  })
  async getJob(
    @Param() params: JobIdParamsDto,
    @HttpUserId() userId: string | undefined,
    @HttpUser() user: UserContext,
    @Req() req: Request,
  ) {
    return this.getJobUseCase.execute({
      id: params.id,
      userId,
      viewer: {
        accountType: user?.accountType,
        ip_address: req.ip,
        user_agent: req.get("user-agent"),
      },
    });
  }

  @Post()
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Create a job",
    description:
      "Creates a new job listing. Authenticated clients use their profile; guests may pass a `signup` payload to create a client account and job in one step. Defaults to DRAFT; pass status=published to go live immediately.",
  })
  @ApiBody({ type: CreateJobDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Job created successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Client profile not found",
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Email already registered",
  })
  async createJob(
    @Body() dto: CreateJobDto,
    @HttpUserId() userId: string | undefined,
    @Req() req: Request,
  ) {
    return this.createJobUseCase.execute({
      ...dto,
      userId,
      payload: { ip_address: req.ip, device_info: req.get("user-agent") },
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update a job",
    description:
      "Updates an existing job listing owned by the authenticated client. Only provided fields are patched.",
  })
  @ApiBody({ type: UpdateJobDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job not found",
  })
  async updateJob(
    @Param() params: JobIdParamsDto,
    @Body() dto: UpdateJobDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateJobUseCase.execute({
      ...dto,
      id: params.id,
      userId: user.userId,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Delete a job",
    description:
      "Deletes a job listing owned by the authenticated client. Performs a soft delete.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job not found",
  })
  async deleteJob(
    @Param() params: JobIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deleteJobUseCase.execute({
      id: params.id,
      userId: user.userId,
    });
  }
}
