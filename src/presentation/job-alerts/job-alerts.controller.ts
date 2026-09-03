import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { CreateJobAlertUseCase } from "@/domain/job-alerts/use-cases/create-job-alert.usecase";
import { ListJobAlertsUseCase } from "@/domain/job-alerts/use-cases/list-job-alerts.usecase";
import { UpdateJobAlertUseCase } from "@/domain/job-alerts/use-cases/update-job-alert.usecase";
import { DeleteJobAlertUseCase } from "@/domain/job-alerts/use-cases/delete-job-alert.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import {
  CreateJobAlertDto,
  JobAlertIdParamsDto,
  UpdateJobAlertDto,
} from "./dto/job-alert.dto";

@ApiTags("Job Alerts")
@Controller("job-alerts")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class JobAlertsController {
  constructor(
    private readonly createJobAlertUseCase: CreateJobAlertUseCase,
    private readonly listJobAlertsUseCase: ListJobAlertsUseCase,
    private readonly updateJobAlertUseCase: UpdateJobAlertUseCase,
    private readonly deleteJobAlertUseCase: DeleteJobAlertUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List job alerts",
    description: "Returns the authenticated user's job alerts (newest first).",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job alerts retrieved successfully",
  })
  async list(@HttpUser() user: UserContext) {
    return this.listJobAlertsUseCase.execute(user.userId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Create a job alert",
    description:
      "Creates a job alert that notifies the user when a matching job is published.",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Job alert created successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "At least one of role, location, or skills is required",
  })
  async create(@Body() body: CreateJobAlertDto, @HttpUser() user: UserContext) {
    return this.createJobAlertUseCase.execute({
      user_id: user.userId,
      role: body.role,
      location: body.location,
      country: body.country,
      salary_min: body.salaryMin,
      currency: body.currency,
      skills: body.skills,
      active: body.active,
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Job alert ID to update" })
  @ApiOperation({
    summary: "Update a job alert",
    description:
      "Partially updates a job alert owned by the authenticated user.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job alert updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job alert not found",
  })
  async update(
    @Param() params: JobAlertIdParamsDto,
    @Body() body: UpdateJobAlertDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateJobAlertUseCase.execute(params.id, user.userId, {
      role: body.role,
      location: body.location,
      country: body.country,
      salary_min: body.salaryMin,
      currency: body.currency,
      skills: body.skills,
      active: body.active,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Job alert ID to delete" })
  @ApiOperation({
    summary: "Delete a job alert",
    description: "Deletes a job alert owned by the authenticated user.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Job alert deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Job alert not found",
  })
  async delete(
    @Param() params: JobAlertIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deleteJobAlertUseCase.execute(params.id, user.userId);
  }
}
