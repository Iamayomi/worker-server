import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { InterviewPolicy } from "./policies/interview.policy";
import { InterviewViewService } from "./policies/interview.policy";
import { ScheduleInterviewUseCase } from "./use-cases/schedule-interview.usecase";
import { AcceptInterviewUseCase } from "./use-cases/accept-interview.usecase";
import { DeclineInterviewUseCase } from "./use-cases/decline-interview.usecase";
import { RequestRescheduleUseCase } from "./use-cases/request-reschedule.usecase";
import { RescheduleInterviewUseCase } from "./use-cases/reschedule-interview.usecase";
import { CancelInterviewUseCase } from "./use-cases/cancel-interview.usecase";
import { CompleteInterviewUseCase } from "./use-cases/complete-interview.usecase";
import { SubmitFeedbackUseCase } from "./use-cases/submit-feedback.usecase";
import { ListInterviewsUseCase } from "./use-cases/list-interviews.usecase";
import { GetInterviewUseCase } from "./use-cases/get-interview.usecase";
import { GetInterviewCalendarUseCase } from "./use-cases/get-interview-calendar.usecase";
import { UpdateInterviewStatusAdminUseCase } from "./use-cases/update-interview-status-admin.usecase";
import { AddInterviewParticipantsUseCase } from "./use-cases/add-interview-participants.usecase";
import { JoinInterviewUseCase } from "./use-cases/join-interview.usecase";
import { AddMeetLinkUseCase } from "./use-cases/add-meet-link.usecase";

const useCases = [
  ScheduleInterviewUseCase,
  AcceptInterviewUseCase,
  DeclineInterviewUseCase,
  RequestRescheduleUseCase,
  RescheduleInterviewUseCase,
  CancelInterviewUseCase,
  CompleteInterviewUseCase,
  SubmitFeedbackUseCase,
  ListInterviewsUseCase,
  GetInterviewUseCase,
  GetInterviewCalendarUseCase,
  UpdateInterviewStatusAdminUseCase,
  AddInterviewParticipantsUseCase,
  JoinInterviewUseCase,
  AddMeetLinkUseCase,
];

@Module({
  imports: [InfrastructureModule, SubscriptionModule],
  providers: [...useCases, InterviewPolicy, InterviewViewService],
  exports: [...useCases, InterviewPolicy, InterviewViewService],
})
export class InterviewModule {}
