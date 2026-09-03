import { Injectable, OnModuleInit } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EventName, EmailTemplateName } from "@/common/enums";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { EventBus } from "../event-bus";
import { NotificationHandler } from "../handlers/notification.handler";
import { JobAlertBlastEvent } from "../interface/event.interface";

@Injectable()
export class JobAlertSubscriber implements OnModuleInit {
  private readonly logger = new StructuredLogger(JobAlertSubscriber.name);

  constructor(
    private readonly eventBus: EventBus,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  onModuleInit(): void {
    this.eventBus.on(EventName.JOB_ALERT_BLAST, (event: JobAlertBlastEvent) =>
      this.handleJobAlertBlast(event),
    );
  }

  async handleJobAlertBlast(event: JobAlertBlastEvent) {
    this.logger.info("Handling job.alert.blast", {
      user_id: event.userId,
      job_title: event.jobTitle,
    });

    await this.notificationHandler.createEmailNotification({
      userId: event.userId,
      email: event.email,
      category: NotificationCategory.JOB,
      title: `New job opportunity: ${event.jobTitle}`,
      message: `${event.companyName} is hiring a ${event.jobTitle} (${event.location || "Remote"}).`,
      templateName: EmailTemplateName.JOB_ALERT_BLAST,
      templateData: {
        name: "",
        jobTitle: event.jobTitle,
        companyName: event.companyName,
        location: event.location,
        workPreference: event.workPreference,
        employmentType: event.employmentType,
        expiresAt: event.expiresAt,
      },
    });
  }
}
