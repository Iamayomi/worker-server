import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EventName } from "@/common/enums/event.enum";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { NotificationHandler } from "../handlers/notification.handler";
import {
  ApplicationSubmittedEvent,
  ApplicationStatusChangedEvent,
  ApplicationShortlistedEvent,
  ApplicationRejectedEvent,
  InterviewScheduledEvent,
  OfferSentEvent,
} from "../event.interface";

@Injectable()
export class ApplicationSubscriber {
  private readonly logger = new StructuredLogger(ApplicationSubscriber.name);

  constructor(private readonly notificationHandler: NotificationHandler) {}

  @OnEvent(EventName.APPLICATION_SUBMITTED)
  async handleApplicationSubmitted(event: ApplicationSubmittedEvent) {
    this.logger.info("Handling application.submitted", {
      application_id: event.applicationId,
    });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.APPLICATION,
      title: "Application Submitted",
      message: `Your application for ${event.jobTitle} at ${event.companyName} has been submitted.`,
    });
  }

  @OnEvent(EventName.APPLICATION_STATUS_CHANGED)
  async handleApplicationStatusChanged(event: ApplicationStatusChangedEvent) {
    this.logger.info("Handling application.status.changed", {
      application_id: event.applicationId,
      new_status: event.newStatus,
    });

    const statusMessages: Record<string, string> = {
      under_review: "is now under review",
      shortlisted: "has been shortlisted",
      interview: "has been moved to interview stage",
      offer: "has received an offer",
      hired: "has been accepted — congratulations!",
      rejected: "was not successful",
    };

    const statusText =
      statusMessages[event.newStatus] || `updated to ${event.newStatus}`;

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.APPLICATION,
      title: "Application Update",
      message: `Your application for ${event.jobTitle} at ${event.companyName} ${statusText}.`,
    });
  }

  @OnEvent(EventName.APPLICATION_SHORTLISTED)
  async handleApplicationShortlisted(event: ApplicationShortlistedEvent) {
    this.logger.info("Handling application.shortlisted", {
      application_id: event.applicationId,
    });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.APPLICATION,
      title: "You've been shortlisted!",
      message: `Great news! You've been shortlisted for ${event.jobTitle} at ${event.companyName}.`,
    });
  }

  @OnEvent(EventName.APPLICATION_REJECTED)
  async handleApplicationRejected(event: ApplicationRejectedEvent) {
    this.logger.info("Handling application.rejected", {
      application_id: event.applicationId,
    });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.APPLICATION,
      title: "Application Update",
      message: `Your application for ${event.jobTitle} at ${event.companyName} was not successful. Keep looking — the right opportunity is out there!`,
    });
  }

  @OnEvent(EventName.INTERVIEW_SCHEDULED)
  async handleInterviewScheduled(event: InterviewScheduledEvent) {
    this.logger.info("Handling interview.scheduled", {
      application_id: event.applicationId,
    });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.INTERVIEW,
      title: "Interview Scheduled",
      message: `You have an interview for ${event.jobTitle} at ${event.companyName} on ${event.date} at ${event.time}.`,
    });
  }

  @OnEvent(EventName.OFFER_SENT)
  async handleOfferSent(event: OfferSentEvent) {
    this.logger.info("Handling offer.sent", {
      application_id: event.applicationId,
    });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.OFFER,
      title: "Job Offer Received!",
      message: `Congratulations! You've received an offer for ${event.jobTitle} at ${event.companyName}.`,
    });
  }
}
