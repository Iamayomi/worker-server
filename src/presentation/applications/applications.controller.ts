import {
  Controller,
  Get,
  Post,
  Patch,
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
import { ApplyJobUseCase } from "@/domain/applications/use-cases/apply-job.usecase";
import { GetApplicationUseCase } from "@/domain/applications/use-cases/get-application.usecase";
import { ListApplicationsUseCase } from "@/domain/applications/use-cases/list-applications.usecase";
import { UpdateApplicationStatusUseCase } from "@/domain/applications/use-cases/update-application-status.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { HttpUser, HttpUserId } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  ApplyJobDto,
  ApplicationIdParamsDto,
  ListApplicationsQueryDto,
  UpdateApplicationStatusDto,
} from "./dto/application.dto";
import { JobIdParamsDto } from "@/presentation/jobs/dto/job.dto";
import { ApplicationStatus } from "@/common";

@ApiTags("Applications")
@Controller()
export class ApplicationsController {
  constructor(
    private readonly applyJobUseCase: ApplyJobUseCase,
    private readonly getApplicationUseCase: GetApplicationUseCase,
    private readonly listApplicationsUseCase: ListApplicationsUseCase,
    private readonly updateApplicationStatusUseCase: UpdateApplicationStatusUseCase,
  ) {}

  @Post("jobs/:id/apply")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Apply to a job",
    description:
      "Submits an application to a published job. Authenticated talents apply directly; guests may pass a `signup` payload to create an account and apply in one step.",
  })
  @ApiBody({ type: ApplyJobDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Application submitted",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job not found",
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Already applied to this job",
  })
  async apply(
    @Param() params: JobIdParamsDto,
    @Body() dto: ApplyJobDto,
    @HttpUserId() userId: string | undefined,
    @Req() req: Request,
  ) {
    return this.applyJobUseCase.execute({
      jobId: params.id,
      userId,
      coverLetter: dto.coverLetter,
      proposedRate: dto.proposedRate,
      currency: dto.currency,
      resumeUrl: dto.resumeUrl,
      signup: dto.signup,
      payload: { ip_address: req.ip, device_info: req.get("user-agent") },
    });
  }

  @Get("applications")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List my applications",
    description:
      "Lists the authenticated talent's applications. Clients may pass `jobId` to view a job's application pipeline.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Applications retrieved successfully",
  })
  async listApplications(
    @Query() query: ListApplicationsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.listApplicationsUseCase.execute({
      userId: user.userId,
      jobId: query.jobId,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get("applications/:id")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get application by ID",
    description:
      "Retrieves a single application. Accessible to the owning talent or the owning client.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Application not found",
  })
  async getApplication(
    @Param() params: ApplicationIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.getApplicationUseCase.execute({
      id: params.id,
      userId: user.userId,
    });
  }

  @Get("jobs/:id/applications")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List applications for a job (client)",
    description:
      "Returns the application pipeline for a job owned by the authenticated client.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Applications retrieved successfully",
  })
  async listJobApplications(
    @Param() params: JobIdParamsDto,
    @Query() query: ListApplicationsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.listApplicationsUseCase.execute({
      userId: user.userId,
      jobId: params.id,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });
  }

  @Patch("applications/:id/status")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update application status",
    description:
      "Clients advance the pipeline (or reject with a reason); talents may withdraw. Moves only forward per the application state machine.",
  })
  @ApiBody({ type: UpdateApplicationStatusDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application status updated",
  })
  async updateStatus(
    @Param() params: ApplicationIdParamsDto,
    @Body() dto: UpdateApplicationStatusDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateApplicationStatusUseCase.execute({
      id: params.id,
      userId: user.userId,
      toStatus: dto.toStatus,
      note: dto.note,
      rejectionReason: dto.rejectionReason,
    });
  }

  @Post("applications/:id/accept")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Accept an offer",
    description:
      "The talent accepts the offer on an application in the `offered` state.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Offer accepted",
  })
  async acceptOffer(
    @Param() params: ApplicationIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateApplicationStatusUseCase.execute({
      id: params.id,
      userId: user.userId,
      toStatus: ApplicationStatus.ACCEPTED,
    });
  }
}
