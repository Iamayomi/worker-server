import { Inject, Injectable } from "@nestjs/common";
import { IEventBus, EVENT_BUS } from "@/common";
import {
  ApplicationSubmittedEvent,
  ApplicationStatusChangedEvent,
  ApplicationShortlistedEvent,
  ApplicationRejectedEvent,
  InterviewScheduledEvent,
  OfferSentEvent,
} from "../event.interface";

@Injectable()
export class ApplicationEventPublisher {
  constructor(@Inject(EVENT_BUS) private readonly eventBus: IEventBus) {}

  async applicationSubmitted(
    applicationId: string,
    userId: string,
    jobId: string,
    jobTitle: string,
    companyName: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new ApplicationSubmittedEvent(
        applicationId,
        userId,
        jobId,
        jobTitle,
        companyName,
        correlationId,
      ),
    );
  }

  async applicationStatusChanged(
    applicationId: string,
    userId: string,
    jobId: string,
    oldStatus: string,
    newStatus: string,
    jobTitle: string,
    companyName: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new ApplicationStatusChangedEvent(
        applicationId,
        userId,
        jobId,
        oldStatus,
        newStatus,
        jobTitle,
        companyName,
        correlationId,
      ),
    );
  }

  async applicationShortlisted(
    applicationId: string,
    userId: string,
    jobId: string,
    jobTitle: string,
    companyName: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new ApplicationShortlistedEvent(
        applicationId,
        userId,
        jobId,
        jobTitle,
        companyName,
        correlationId,
      ),
    );
  }

  async applicationRejected(
    applicationId: string,
    userId: string,
    jobId: string,
    jobTitle: string,
    companyName: string,
    reason?: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new ApplicationRejectedEvent(
        applicationId,
        userId,
        jobId,
        jobTitle,
        companyName,
        reason,
        correlationId,
      ),
    );
  }

  async interviewScheduled(
    applicationId: string,
    userId: string,
    jobTitle: string,
    companyName: string,
    date: string,
    time: string,
    interviewType: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new InterviewScheduledEvent(
        applicationId,
        userId,
        jobTitle,
        companyName,
        date,
        time,
        interviewType,
        correlationId,
      ),
    );
  }

  async offerSent(
    applicationId: string,
    userId: string,
    jobTitle: string,
    companyName: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new OfferSentEvent(
        applicationId,
        userId,
        jobTitle,
        companyName,
        correlationId,
      ),
    );
  }
}
