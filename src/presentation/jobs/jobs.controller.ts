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
import { ListJobsUseCase } from "@/domain/jobs/use-cases/list-jobs.usecase";
import { ListMyJobsUseCase } from "@/domain/jobs/use-cases/list-my-jobs.usecase";
import { RecommendJobsUseCase } from "@/domain/jobs/use-cases/recommend-jobs.usecase";
import { GetJobAnalyticsUseCase } from "@/domain/jobs/use-cases/get-job-analytics.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { Public } from "@/common/decorators/auth.decorator";
import { HttpUser, HttpUserId } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  CreateJobDto,
  UpdateJobDto,
  JobIdParamsDto,
  ListJobsQueryDto,
  ListMyJobsQueryDto,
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
    private readonly listJobsUseCase: ListJobsUseCase,
    private readonly listMyJobsUseCase: ListMyJobsUseCase,
    private readonly recommendJobsUseCase: RecommendJobsUseCase,
    private readonly getJobAnalyticsUseCase: GetJobAnalyticsUseCase,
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
    });
  }

  @Public()
  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get job by ID",
    description:
      "Retrieves a single published job listing by its unique identifier. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job not found",
  })
  async getJob(@Param() params: JobIdParamsDto) {
    return this.getJobUseCase.execute({ id: params.id });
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
