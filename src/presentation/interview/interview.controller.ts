import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Req,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Request } from "express";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { ScheduleInterviewUseCase } from "@/domain/interview/use-cases/schedule-interview.usecase";
import { AcceptInterviewUseCase } from "@/domain/interview/use-cases/accept-interview.usecase";
import { DeclineInterviewUseCase } from "@/domain/interview/use-cases/decline-interview.usecase";
import { RequestRescheduleUseCase } from "@/domain/interview/use-cases/request-reschedule.usecase";
import { RescheduleInterviewUseCase } from "@/domain/interview/use-cases/reschedule-interview.usecase";
import { CancelInterviewUseCase } from "@/domain/interview/use-cases/cancel-interview.usecase";
import { CompleteInterviewUseCase } from "@/domain/interview/use-cases/complete-interview.usecase";
import { SubmitFeedbackUseCase } from "@/domain/interview/use-cases/submit-feedback.usecase";
import { ListInterviewsUseCase } from "@/domain/interview/use-cases/list-interviews.usecase";
import { GetInterviewUseCase } from "@/domain/interview/use-cases/get-interview.usecase";
import { GetInterviewCalendarUseCase } from "@/domain/interview/use-cases/get-interview-calendar.usecase";
import { UpdateInterviewStatusAdminUseCase } from "@/domain/interview/use-cases/update-interview-status-admin.usecase";
import { AddInterviewParticipantsUseCase } from "@/domain/interview/use-cases/add-interview-participants.usecase";
import { JoinInterviewUseCase } from "@/domain/interview/use-cases/join-interview.usecase";
import { AddMeetLinkUseCase } from "@/domain/interview/use-cases/add-meet-link.usecase";
import {
  ScheduleInterviewDto,
  InterviewParamDto,
  InterviewNoteDto,
  RequestRescheduleDto,
  RescheduleInterviewDto,
  SubmitFeedbackDto,
  ListInterviewsQueryDto,
  InterviewCalendarQueryDto,
  UpdateInterviewStatusAdminDto,
  AddInterviewParticipantsDto,
  JoinInterviewDto,
} from "./dto/interview.dto";

@ApiTags("Interviews")
@Controller("interviews")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class InterviewController {
  constructor(
    private readonly scheduleInterviewUseCase: ScheduleInterviewUseCase,
    private readonly acceptInterviewUseCase: AcceptInterviewUseCase,
    private readonly declineInterviewUseCase: DeclineInterviewUseCase,
    private readonly requestRescheduleUseCase: RequestRescheduleUseCase,
    private readonly rescheduleInterviewUseCase: RescheduleInterviewUseCase,
    private readonly cancelInterviewUseCase: CancelInterviewUseCase,
    private readonly completeInterviewUseCase: CompleteInterviewUseCase,
    private readonly submitFeedbackUseCase: SubmitFeedbackUseCase,
    private readonly listInterviewsUseCase: ListInterviewsUseCase,
    private readonly getInterviewUseCase: GetInterviewUseCase,
    private readonly getInterviewCalendarUseCase: GetInterviewCalendarUseCase,
    private readonly updateInterviewStatusAdminUseCase: UpdateInterviewStatusAdminUseCase,
    private readonly addInterviewParticipantsUseCase: AddInterviewParticipantsUseCase,
    private readonly joinInterviewUseCase: JoinInterviewUseCase,
    private readonly addMeetLinkUseCase: AddMeetLinkUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: "Schedule an interview" })
  async schedule(@Req() req: Request, @Body() body: ScheduleInterviewDto) {
    return this.scheduleInterviewUseCase.execute({
      userId: req.user.userId,
      applicationId: body.applicationId,
      type: body.type,
      scheduledAt: new Date(body.scheduledAt),
      timezone: body.timezone,
      durationMinutes: body.durationMinutes,
      meetingLink: body.meetingLink,
      location: body.location,
      note: body.note,
      candidateIds: body.candidateIds,
      interviewerIds: body.interviewerIds,
      createMeetLink: body.createMeetLink,
      videoProvider: body.videoProvider,
    });
  }

  @Get()
  @ApiOperation({ summary: "List interviews for the current user" })
  async list(@Req() req: Request, @Query() query: ListInterviewsQueryDto) {
    return this.listInterviewsUseCase.execute({
      userId: req.user.userId,
      status: query.status,
      type: query.type,
      companyName: query.companyName,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    });
  }

  @Get("calendar")
  @ApiOperation({ summary: "Get interview calendar links + ICS" })
  async calendar(
    @Req() req: Request,
    @Query() query: InterviewCalendarQueryDto,
  ) {
    return this.getInterviewCalendarUseCase.execute({
      userId: req.user.userId,
      status: query.status,
      type: query.type,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      limit: query.limit ?? 50,
    });
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single interview" })
  async getById(@Req() req: Request, @Param() params: InterviewParamDto) {
    return this.getInterviewUseCase.execute({
      id: params.id,
      userId: req.user.userId,
    });
  }

  @Post(":id/accept")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Accept an interview invitation" })
  async accept(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: InterviewNoteDto,
  ) {
    return this.acceptInterviewUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      note: body.note,
    });
  }

  @Post(":id/decline")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Decline an interview invitation" })
  async decline(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: InterviewNoteDto,
  ) {
    return this.declineInterviewUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      note: body.note,
    });
  }

  @Post(":id/participants")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Add participants to an interview (client owner)",
  })
  async addParticipants(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: AddInterviewParticipantsDto,
  ) {
    return this.addInterviewParticipantsUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      candidateIds: body.candidateIds,
      interviewerIds: body.interviewerIds,
      note: body.note,
    });
  }

  @Post(":id/join")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Join an interview as a client team member (interviewer)",
  })
  async join(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: JoinInterviewDto,
  ) {
    return this.joinInterviewUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      note: body.note,
    });
  }

  @Post(":id/meet-link")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Create a Google Meet link for a video call interview (client)",
  })
  async addMeetLink(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: InterviewNoteDto,
  ) {
    return this.addMeetLinkUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      note: body.note,
    });
  }

  @Post(":id/reschedule/request")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Request a reschedule (client)" })
  async requestReschedule(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: RequestRescheduleDto,
  ) {
    return this.requestRescheduleUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      proposedAt: new Date(body.proposedAt),
      note: body.note,
    });
  }

  @Post(":id/reschedule")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Confirm a reschedule (client)" })
  async reschedule(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: RescheduleInterviewDto,
  ) {
    return this.rescheduleInterviewUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      scheduledAt: new Date(body.scheduledAt),
      timezone: body.timezone,
      note: body.note,
    });
  }

  @Post(":id/cancel")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Cancel a scheduled interview (client)" })
  async cancel(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: InterviewNoteDto,
  ) {
    return this.cancelInterviewUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      note: body.note,
    });
  }

  @Post(":id/complete")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Mark an interview as completed (client)" })
  async complete(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: InterviewNoteDto,
  ) {
    return this.completeInterviewUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      note: body.note,
    });
  }

  @Post(":id/feedback")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Submit interview feedback (client)" })
  async submitFeedback(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: SubmitFeedbackDto,
  ) {
    return this.submitFeedbackUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      rating: body.rating,
      technicalSkills: body.technicalSkills,
      communication: body.communication,
      experience: body.experience,
      cultureFit: body.cultureFit,
      recommendation: body.recommendation,
      feedback: body.feedback,
    });
  }

  @Patch(":id/status")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Update interview status (admin)" })
  async updateStatusAdmin(
    @Req() req: Request,
    @Param() params: InterviewParamDto,
    @Body() body: UpdateInterviewStatusAdminDto,
  ) {
    return this.updateInterviewStatusAdminUseCase.execute({
      id: params.id,
      userId: req.user.userId,
      toStatus: body.toStatus,
      note: body.note,
    });
  }
}
