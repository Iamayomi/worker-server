import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityEventRepository } from "@/infrastructure/database/community/community-event.repository";
import { EventRsvpRepository } from "@/infrastructure/database/community/event-rsvp.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { EmailTemplateName } from "@/common";

export interface SendEventRemindersResult {
  eventsChecked: number;
  remindersSent: number;
}

const REMINDER_WINDOW_MINUTES = 60 * 24; // 24 hours

@Injectable()
export class SendEventRemindersUseCase {
  private readonly logger = new StructuredLogger(
    SendEventRemindersUseCase.name,
  );

  constructor(
    private readonly eventRepo: CommunityEventRepository,
    private readonly rsvpRepo: EventRsvpRepository,
    private readonly userRepo: UserRepository,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  async execute(): Promise<IApiResponse<SendEventRemindersResult>> {
    try {
      const events = await this.eventRepo.findUpcomingReminderCandidates(
        REMINDER_WINDOW_MINUTES,
      );

      let remindersSent = 0;
      for (const event of events) {
        const eventId = event.id;
        try {
          const userIds = await this.rsvpRepo.listUserIdsForEvent(eventId);
          if (userIds.length === 0) {
            await this.eventRepo.markReminderSent(eventId);
            continue;
          }

          const users = await this.userRepo.findByIdsDomain(userIds);
          const usersByEmail = new Map(
            users.filter(user => user.email).map(user => [user.id, user.email]),
          );

          for (const userId of userIds) {
            const title = `Event reminder: ${event.snapshot().title}`;
            const message = `The event "${event.snapshot().title}" starts in 24 hours. Don't miss it!`;

            await this.notificationHandler.createInAppNotification({
              userId,
              category: NotificationCategory.COMMUNITY,
              title,
              message,
              metadata: {
                eventId,
                communityId: event.community_id,
              },
            });

            const email = usersByEmail.get(userId);
            if (email) {
              await this.notificationHandler.createEmailNotification({
                userId,
                email,
                category: NotificationCategory.COMMUNITY,
                title,
                message,
                templateName: EmailTemplateName.EVENT_REMINDER,
                templateData: {
                  eventTitle: event.snapshot().title,
                  startsAt: event.snapshot().starts_at.toISOString(),
                },
              });
            }

            remindersSent++;
          }

          await this.eventRepo.markReminderSent(eventId);
        } catch (error) {
          this.logger.error("Failed to send reminder for event", error, {
            eventId,
          });
        }
      }

      this.logger.info("Event reminders processed", {
        eventsChecked: events.length,
        remindersSent,
      });

      return ResponseBuilder.success({
        eventsChecked: events.length,
        remindersSent,
      });
    } catch (error) {
      this.logger.error("Send event reminders failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to send event reminders"),
      );
    }
  }
}
