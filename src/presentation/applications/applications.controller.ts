import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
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
  ApiQuery,
} from "@nestjs/swagger";
import { ApplyJobUseCase } from "@/domain/applications/use-cases/apply-job.usecase";
import { UpdateApplicationStatusUseCase } from "@/domain/applications/use-cases/update-application-status.usecase";
import { ListApplicationsUseCase } from "@/domain/applications/use-cases/list-applications.usecase";
import { GetApplicationUseCase } from "@/domain/applications/use-cases/get-application.usecase";
import { WithdrawApplicationUseCase } from "@/domain/applications/use-cases/withdraw-application.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  CreateApplicationDto,
  UpdateApplicationStatusDto,
  ApplicationIdParamsDto,
  ListApplicationsQueryDto,
} from "./dto/application.dto";

@ApiTags("Applications")
@Controller("applications")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class ApplicationsController {
  constructor(
    private readonly applyJobUseCase: ApplyJobUseCase,
    private readonly updateApplicationStatusUseCase: UpdateApplicationStatusUseCase,
    private readonly listApplicationsUseCase: ListApplicationsUseCase,
    private readonly getApplicationUseCase: GetApplicationUseCase,
    private readonly withdrawApplicationUseCase: WithdrawApplicationUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List applications (talent: all; client: by jobId)",
    description:
      "For talents, returns all their applications. For clients, returns applications filtered by the optional jobId query parameter.",
  })
  @ApiQuery({ name: "jobId", required: false, type: String })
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
    });
  }

  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get application by ID",
    description: "Retrieves a single job application by its unique identifier.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Application not found",
  })
  async getApplication(@Param() params: ApplicationIdParamsDto) {
    return this.getApplicationUseCase.execute({ id: params.id });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Apply to a job",
    description:
      "Submits a job application for the authenticated talent. Requires a talent profile.",
  })
  @ApiBody({ type: CreateApplicationDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Application submitted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile or job not found",
  })
  async apply(
    @Body() dto: CreateApplicationDto,
    @HttpUser() user: UserContext,
  ) {
    return this.applyJobUseCase.execute({
      ...dto,
      userId: user.userId,
    });
  }

  @Patch(":id/status")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update application status (client only)",
    description:
      "Updates the status of an application. Only the client who owns the associated job can change status. Enforces valid status transitions.",
  })
  @ApiBody({ type: UpdateApplicationStatusDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application status updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Application not found",
  })
  async updateStatus(
    @Param() params: ApplicationIdParamsDto,
    @Body() dto: UpdateApplicationStatusDto,
    @HttpUser() user: UserContext,
  ) {
    dto.id = params.id;
    dto.userId = user.userId;
    return this.updateApplicationStatusUseCase.execute(dto);
  }

  @Post(":id/withdraw")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Withdraw application (talent only)",
    description:
      "Withdraws a job application. Only the talent who submitted the application can withdraw it.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application withdrawn successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Application not found",
  })
  async withdraw(
    @Param() params: ApplicationIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.withdrawApplicationUseCase.execute({
      id: params.id,
      userId: user.userId,
    });
  }
}
