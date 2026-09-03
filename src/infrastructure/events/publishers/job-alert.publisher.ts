import { Inject, Injectable } from "@nestjs/common";
import { IEventBus, EVENT_BUS } from "@/common";
import { JobAlertBlastEvent } from "../interface/event.interface";

@Injectable()
export class JobAlertPublisher {
  constructor(@Inject(EVENT_BUS) private readonly eventBus: IEventBus) {}

  async jobAlertBlast(data: {
    userId: string;
    email: string;
    jobTitle: string;
    companyName: string;
    location: string;
    workPreference: string;
    employmentType: string;
    expiresAt: string;
    correlationId?: string;
  }) {
    await this.eventBus.publish(
      new JobAlertBlastEvent(
        data.userId,
        data.email,
        data.jobTitle,
        data.companyName,
        data.location,
        data.workPreference,
        data.employmentType,
        data.expiresAt,
        data.correlationId,
      ),
    );
  }
}
