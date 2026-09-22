import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobAlertSubscriptionRepository } from "@/infrastructure/database/job-alerts/job-alert-subscription.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  JobAlertSubscriptionData,
  UnsubscribeJobAlertInput,
} from "../interface/job-alert-subscription.interface";

@Injectable()
export class UnsubscribeJobAlertUseCase {
  private readonly logger = new StructuredLogger(
    UnsubscribeJobAlertUseCase.name,
  );

  constructor(
    private readonly subscriptionRepo: JobAlertSubscriptionRepository,
  ) {}

  async execute(
    input: UnsubscribeJobAlertInput,
  ): Promise<IApiResponse<JobAlertSubscriptionData>> {
    try {
      const email = (input.email ?? "").trim().toLowerCase();

      const existing = await this.subscriptionRepo.findByEmail(email);
      if (!existing) {
        return ResponseBuilder.error(
          createNotFoundError("Job alert subscription", "email"),
        );
      }

      if (!existing.active) {
        return ResponseBuilder.success(
          {
            id: existing.id,
            email: existing.email,
            active: false,
            createdAt: existing.created_at,
            updatedAt: existing.updated_at,
          },
          "Already unsubscribed from job alerts",
        );
      }

      const deactivated = await this.subscriptionRepo.deactivateByEmail(email);
      if (!deactivated) {
        return ResponseBuilder.error(
          createNotFoundError("Job alert subscription", "email"),
        );
      }

      return ResponseBuilder.success(
        {
          id: existing.id,
          email: existing.email,
          active: false,
          createdAt: existing.created_at,
          updatedAt: existing.updated_at,
        },
        "Unsubscribed from job alerts",
      );
    } catch (error) {
      this.logger.error("Unsubscribe from job alerts failed", error);
      return ResponseBuilder.internalError(
        "Failed to unsubscribe from job alerts",
      );
    }
  }
}
