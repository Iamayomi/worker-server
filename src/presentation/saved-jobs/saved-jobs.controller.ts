import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import { SaveJobUseCase } from "@/domain/saved-jobs/use-cases/save-job.usecase";
import { UnsaveJobUseCase } from "@/domain/saved-jobs/use-cases/unsave-job.usecase";
import { ListSavedJobsUseCase } from "@/domain/saved-jobs/use-cases/list-saved-jobs.usecase";
import { ListSavedJobIdsUseCase } from "@/domain/saved-jobs/use-cases/list-saved-job-ids.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { JobIdParamsDto } from "@/presentation/jobs/dto/job.dto";
import { ListSavedJobsQueryDto, SaveJobDto } from "./dto/saved-job.dto";

@ApiTags("Saved Jobs")
@Controller("saved-jobs")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class SavedJobsController {
  constructor(
    private readonly saveJobUseCase: SaveJobUseCase,
    private readonly unsaveJobUseCase: UnsaveJobUseCase,
    private readonly listSavedJobsUseCase: ListSavedJobsUseCase,
    private readonly listSavedJobIdsUseCase: ListSavedJobIdsUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List saved jobs",
    description:
      "Returns the authenticated talent's saved jobs (newest first) with full listing data and pagination.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Saved jobs retrieved successfully",
  })
  async list(
    @Query() query: ListSavedJobsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.listSavedJobsUseCase.execute({
      userId: user.userId,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get("ids")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List saved job ids",
    description:
      "Returns the IDs of every job the authenticated talent has saved, for rendering save-button state.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Saved job ids retrieved successfully",
  })
  async listIds(@HttpUser() user: UserContext) {
    return this.listSavedJobIdsUseCase.execute({ userId: user.userId });
  }

  @Post(":id")
  @HttpCode(HttpStatus.CREATED)
  @ApiParam({ name: "id", description: "Job ID to save" })
  @ApiOperation({
    summary: "Save a job",
    description:
      "Bookmarks a job for the authenticated talent. Idempotent — saving an already-saved job succeeds.",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Job saved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile or job not found",
  })
  async save(@Param() params: JobIdParamsDto, @HttpUser() user: UserContext) {
    const dto: SaveJobDto = {
      userId: user.userId,
      jobId: params.id,
    };
    return this.saveJobUseCase.execute(dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Job ID to remove" })
  @ApiOperation({
    summary: "Unsave a job",
    description:
      "Removes a job bookmark for the authenticated talent. Idempotent — removing an unsaved job succeeds.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job removed from saved jobs",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async unsave(
    @Param() params: JobIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    const dto: SaveJobDto = {
      userId: user.userId,
      jobId: params.id,
    };
    return this.unsaveJobUseCase.execute(dto);
  }
}
