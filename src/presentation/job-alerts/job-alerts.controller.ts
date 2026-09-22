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
  Query,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Response } from "express";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { CreateJobAlertUseCase } from "@/domain/job-alerts/use-cases/create-job-alert.usecase";
import { ListJobAlertsUseCase } from "@/domain/job-alerts/use-cases/list-job-alerts.usecase";
import { UpdateJobAlertUseCase } from "@/domain/job-alerts/use-cases/update-job-alert.usecase";
import { DeleteJobAlertUseCase } from "@/domain/job-alerts/use-cases/delete-job-alert.usecase";
import { SubscribeJobAlertUseCase } from "@/domain/job-alerts/use-cases/subscribe-job-alert.usecase";
import { UnsubscribeJobAlertUseCase } from "@/domain/job-alerts/use-cases/unsubscribe-job-alert.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser, Public } from "@/common/decorators/auth.decorator";
import { RequireTurnstile } from "@/common/decorators/turnstile.decorator";
import {
  CreateJobAlertDto,
  JobAlertIdParamsDto,
  UpdateJobAlertDto,
} from "./dto/job-alert.dto";
import { SubscribeJobAlertDto } from "./dto/subscribe-job-alert.dto";
import { renderUnsubscribePage } from "@/common/utils/unsubscribe-page.utils";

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
    private readonly subscribeJobAlertUseCase: SubscribeJobAlertUseCase,
    private readonly unsubscribeJobAlertUseCase: UnsubscribeJobAlertUseCase,
  ) {}

  @Public()
  @RequireTurnstile()
  @Post("subscribe")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Subscribe to job alerts",
    description:
      "Public endpoint used by the landing page. Subscribes an email to receive new job alerts without requiring an account.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Subscribed to job alerts successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid email address",
  })
  async subscribe(@Body() body: SubscribeJobAlertDto) {
    return this.subscribeJobAlertUseCase.execute({ email: body.email });
  }

  @Public()
  @Get("unsubscribe")
  @HttpCode(HttpStatus.OK)
  @ApiQuery({
    name: "email",
    required: true,
    description: "Email to unsubscribe",
  })
  @ApiOperation({
    summary: "Unsubscribe from job alerts",
    description:
      "Public one-click unsubscribe endpoint. Deactivates the subscription and returns an HTML confirmation page.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Renders an HTML confirmation page",
  })
  async unsubscribe(@Query("email") email: string, @Res() res: Response) {
    const result = await this.unsubscribeJobAlertUseCase.execute({
      email: email ?? "",
    });

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res
      .status(HttpStatus.OK)
      .send(renderUnsubscribePage(result.success, email));
    return;
  }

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
