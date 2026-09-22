import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobAlertSubscriptionRepository } from "@/infrastructure/database/job-alerts/job-alert-subscription.repository";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  JobAlertSubscriptionData,
  SubscribeJobAlertInput,
} from "../interface/job-alert-subscription.interface";

/**
 * Public subscription for landing-page job alerts.
 * Idempotent: subscribing an active email returns the existing record.
 */
@Injectable()
export class SubscribeJobAlertUseCase {
  private readonly logger = new StructuredLogger(
    SubscribeJobAlertUseCase.name,
  );

  constructor(
    private readonly subscriptionRepo: JobAlertSubscriptionRepository,
  ) {}

  async execute(
    input: SubscribeJobAlertInput,
  ): Promise<IApiResponse<JobAlertSubscriptionData>> {
    try {
      const email = (input.email ?? "").trim().toLowerCase();

      if (!email) {
        return ResponseBuilder.error(
          createBadRequestError("Email is required", "email"),
        );
      }

      const existing = await this.subscriptionRepo.findByEmail(email);

      if (existing && existing.active) {
        return ResponseBuilder.success(
          {
            id: existing.id,
            email: existing.email,
            active: existing.active,
            createdAt: existing.created_at,
            updatedAt: existing.updated_at,
          },
          "Already subscribed to job alerts",
        );
      }

      const saved = existing
        ? await this.subscriptionRepo.update(existing.id, { active: true })
        : await this.subscriptionRepo.create({ email, active: true });

      return ResponseBuilder.success(
        {
          id: saved.id,
          email: saved.email,
          active: saved.active,
          createdAt: saved.created_at,
          updatedAt: saved.updated_at,
        },
        "Subscribed to job alerts",
      );
    } catch (error) {
      this.logger.error("Subscribe to job alerts failed", error);
      return ResponseBuilder.internalError("Failed to subscribe to job alerts");
    }
  }
}