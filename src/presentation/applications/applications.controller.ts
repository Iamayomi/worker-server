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
import { ApplyJobUseCase } from "@/domain/applications/use-cases/apply-job.usecase";
import { GetApplicationUseCase } from "@/domain/applications/use-cases/get-application.usecase";
import { ListApplicationsUseCase } from "@/domain/applications/use-cases/list-applications.usecase";
import { ListAllApplicationsUseCase } from "@/domain/applications/use-cases/list-all-applications.usecase";
import { GetApplicationAnalyticsUseCase } from "@/domain/applications/use-cases/get-application-analytics.usecase";
import { UpdateApplicationStatusUseCase } from "@/domain/applications/use-cases/update-application-status.usecase";
import { DeleteApplicationAdminUseCase } from "@/domain/applications/use-cases/delete-application-admin.usecase";
import { GetApplicationAdminUseCase } from "@/domain/applications/use-cases/get-application-admin.usecase";
import { UpdateApplicationStatusAdminUseCase } from "@/domain/applications/use-cases/update-application-status-admin.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { HttpUser, HttpUserId } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  ApplyJobDto,
  ApplicationIdParamsDto,
  ListApplicationsQueryDto,
  ListAllApplicationsQueryDto,
  UpdateApplicationStatusDto,
} from "./dto/application.dto";
import { JobIdParamsDto } from "@/presentation/jobs/dto/job.dto";
import { ApplicationStatus, UserRole } from "@/common";

@ApiTags("Applications")
@Controller()
export class ApplicationsController {
  constructor(
    private readonly applyJobUseCase: ApplyJobUseCase,
    private readonly getApplicationUseCase: GetApplicationUseCase,
    private readonly listApplicationsUseCase: ListApplicationsUseCase,
    private readonly listAllApplicationsUseCase: ListAllApplicationsUseCase,
    private readonly getApplicationAnalyticsUseCase: GetApplicationAnalyticsUseCase,
    private readonly updateApplicationStatusUseCase: UpdateApplicationStatusUseCase,
    private readonly deleteApplicationAdminUseCase: DeleteApplicationAdminUseCase,
    private readonly getApplicationAdminUseCase: GetApplicationAdminUseCase,
    private readonly updateApplicationStatusAdminUseCase: UpdateApplicationStatusAdminUseCase,
  ) {}

  @Post("jobs/:id/apply")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Apply to a job",
    description:
      "Submits an application to a published job. Authenticated talents apply with their profile; guests may provide a `signup` payload to create a talent account and apply in one step.",
  })
  @ApiBody({ type: ApplyJobDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Application submitted",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "Authentication required",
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
    @Req() req: Request,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.applyJobUseCase.execute({
      jobId: params.id,
      userId,
      applicantFirstName: dto.applicantFirstName,
      applicantLastName: dto.applicantLastName,
      applicantEmail: dto.applicantEmail,
      applicantPhone: dto.applicantPhone,
      yearsOfExperience: dto.yearsOfExperience,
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

  @Get("applications/analytics")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get application analytics",
    description:
      "Returns application analytics for the authenticated user: total applications, counts by status, and a daily activity chart. Talents see their own applications; clients see applications across their jobs.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application analytics retrieved successfully",
  })
  async getAnalytics(
    @HttpUser() user: UserContext,
    @Query("days") days?: number,
  ) {
    return this.getApplicationAnalyticsUseCase.execute({
      userId: user.userId,
      days,
    });
  }

  @Get("applications/admin/all")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List all applications (admin)",
    description:
      "Returns every application across all jobs with applicant, job and company info. Supports status filter, applicant account-type filter, search and pagination.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Applications retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Requires super admin or admin role",
  })
  async listAllApplications(@Query() query: ListAllApplicationsQueryDto) {
    return this.listAllApplicationsUseCase.execute(query);
  }

  @Get("applications/admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get application by ID (admin)",
    description:
      "Retrieves the full detail of any application, including the job and talent sides. Admin only.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Application not found",
  })
  async getApplicationAdmin(@Param() params: ApplicationIdParamsDto) {
    return this.getApplicationAdminUseCase.execute({ id: params.id });
  }

  @Patch("applications/admin/:id/status")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update application status (admin)",
    description:
      "Admins override an application's status, respecting the state machine.",
  })
  @ApiBody({ type: UpdateApplicationStatusDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application status updated",
  })
  async updateStatusAdmin(
    @Param() params: ApplicationIdParamsDto,
    @Body() dto: UpdateApplicationStatusDto,
  ) {
    return this.updateApplicationStatusAdminUseCase.execute({
      id: params.id,
      toStatus: dto.toStatus,
      note: dto.note,
      rejectionReason: dto.rejectionReason,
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

  @Delete("applications/admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Delete an application (admin)",
    description: "Soft-deletes any application. Admin only.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application deleted successfully",
  })
  async deleteAdmin(@Param() params: ApplicationIdParamsDto) {
    return this.deleteApplicationAdminUseCase.execute({ id: params.id });
  }
}
