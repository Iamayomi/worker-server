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
} from "@nestjs/common";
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
import { RecommendJobsUseCase } from "@/domain/jobs/use-cases/recommend-jobs.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public } from "@/common/decorators/auth.decorator";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { CreateJobDto, UpdateJobDto, JobIdParamsDto, ListJobsQueryDto } from "./dto/job.dto";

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
    private readonly recommendJobsUseCase: RecommendJobsUseCase,
  ) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List published jobs",
    description:
      "Returns all published job listings. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Jobs retrieved successfully",
  })
  async listJobs(@Query() query: ListJobsQueryDto) {
    return this.listJobsUseCase.execute(query);
  }

  @Public()
  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get job by ID",
    description:
      "Retrieves a single job listing by its unique identifier. Accessible without authentication.",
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
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Create a job",
    description:
      "Creates a new job listing in DRAFT status for the authenticated client. Requires client profile.",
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
  async createJob(@Body() dto: CreateJobDto, @HttpUser() user: UserContext) {
    return this.createJobUseCase.execute({
      ...dto,
      userId: user.userId,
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

  @Get("recommendations")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get job recommendations based on talent skills",
    description:
      "Returns jobs matching the authenticated talent's skills using LIKE-based skill matching.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job recommendations retrieved successfully",
  })
  async recommendJobs(
    @Query() query: ListJobsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.recommendJobsUseCase.execute({ userId: user.userId, ...query });
  }
}
