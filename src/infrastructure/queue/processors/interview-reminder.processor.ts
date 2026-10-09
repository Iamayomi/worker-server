import { Processor } from "@nestjs/bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import { InterviewStatus, InterviewParty, QueueName } from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { EmailHandler } from "@/infrastructure/events/handlers/email.handler";
import { NotificationCategory } from "@/common";
import { InterviewReminderJobData } from "../interface/interview-reminder.interface";
import { BaseQueueProcessor } from "../base-queue.processor";

/**
 * InterviewReminderProcessor
 * Fires a scheduled in-app reminder to invited talents shortly before an
 * interview. Skips interviews that were cancelled or rescheduled away.
 */
@Processor(QueueName.INTERVIEW_REMINDERS)
export class InterviewReminderProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(
    InterviewReminderProcessor.name,
  );

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly userRepo: UserRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly emailHandler: EmailHandler,
  ) {
    super();
  }

  async process(job: Job<InterviewReminderJobData>): Promise<void> {
    const { interviewId } = job.data;

    try {
      const interview = await this.interviewRepo.findByIdDomain(interviewId);
      if (!interview) {
        this.logger.warn("Interview reminder skipped: interview not found", {
          interviewId,
        });
        return;
      }

      if (interview.status !== InterviewStatus.SCHEDULED) {
        this.logger.info(
          "Interview reminder skipped: interview not scheduled",
          {
            interviewId,
            status: interview.status,
          },
        );
        return;
      }

      const participants =
        await this.interviewRepo.findParticipantsByInterviewId(interviewId);
      const talents = await Promise.all(
        participants
          .filter(p => p.party === InterviewParty.TALENT)
          .map(p => this.talentProfileRepo.findById(p.profile_id)),
      );

      const jobTitle = (await this.jobRepo.findByIdDomain(interview.job_id))
        ?.title;

      const eventDate = interview.scheduled_at
        ? interview.scheduled_at.toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
          })
        : undefined;
      const eventTime = interview.scheduled_at
        ? interview.scheduled_at.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          })
        : undefined;

      await Promise.all(
        talents.map(async (talent) => {
          if (!talent) return;

          await this.notificationHandler.createInAppNotification({
            userId: talent.user_id,
            category: NotificationCategory.INTERVIEW,
            title: "Interview reminder",
            message: jobTitle
              ? `Reminder: your interview for ${jobTitle} is coming up soon`
              : "Reminder: you have an interview coming up soon",
            metadata: { interviewId },
          });

          const user = await this.userRepo.findByIdDomain(talent.user_id);
          if (user) {
            await this.emailHandler.sendEventReminderEmail(user.email, {
              eventTitle: jobTitle
                ? `Interview: ${jobTitle}`
                : "Upcoming interview",
              eventDate,
              eventTime,
              eventLocation: interview.location,
              eventUrl: interview.meeting_link,
            });
          }
        }),
      );

      this.logger.info("Interview reminder delivered", {
        interviewId,
        recipientCount: talents.filter(Boolean).length,
      });
    } catch (error) {
      this.logger.error(
        "Interview reminder job failed",
        error instanceof Error ? error : new Error("Unknown error"),
        { interviewId },
      );
      throw error;
    }
  }
}
