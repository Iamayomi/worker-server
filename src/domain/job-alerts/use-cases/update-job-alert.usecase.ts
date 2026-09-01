import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobAlertRepository } from "@/infrastructure/database/job-alerts/job-alert.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import {
  UpdateJobAlertInput,
  JobAlertMutationData,
} from "../interface/job-alert.interface";

@Injectable()
export class UpdateJobAlertUseCase {
  private readonly logger = new StructuredLogger(UpdateJobAlertUseCase.name);

  constructor(
    private readonly jobAlertRepo: JobAlertRepository,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  async execute(
    alertId: string,
    userId: string,
    input: UpdateJobAlertInput,
  ): Promise<IApiResponse<JobAlertMutationData>> {
    try {
      const existing = await this.jobAlertRepo.findByIdAndUser(alertId, userId);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Job alert", "id"));
      }

      const current = existing.snapshot();
      const resolve = (
        value: string | null | undefined,
        fallback: string | null,
      ): string | null =>
        value === undefined ? fallback : (value || "").trim() || null;

      const nextRole = resolve(input.role, current.role);
      const nextLocation = resolve(input.location, current.location);
      const nextCountry = resolve(input.country, current.country);
      const nextCurrency =
        resolve(input.currency, current.currency)?.toUpperCase() ?? null;
      const nextSkills =
        input.skills !== undefined
          ? input.skills.map(skill => skill.trim()).filter(Boolean)
          : current.skills;

      if (!nextRole && !nextLocation && nextSkills.length === 0) {
        return ResponseBuilder.error(
          createBadRequestError(
            "A job alert needs at least a role, a location, or a skill",
            "role",
          ),
        );
      }

      const wasActive = current.active;
      const updated = existing.update({
        role: nextRole,
        location: nextLocation,
        country: nextCountry,
        salary_min:
          input.salary_min !== undefined
            ? input.salary_min
            : current.salary_min,
        currency: nextCurrency,
        skills: nextSkills,
        active: input.active ?? current.active,
      });

      const saved = await this.jobAlertRepo.saveDomain(updated);

      if (saved.active && !wasActive) {
        try {
          await this.notificationHandler.createInAppNotification({
            userId,
            category: NotificationCategory.SYSTEM,
            title: "Job alert active",
            message: "We'll let you know when new jobs match your alert.",
            metadata: { alertId: saved.id ?? alertId },
          });
        } catch (error) {
          this.logger.error(
            "Failed to send job alert activation notice",
            error,
          );
        }
      }

      return ResponseBuilder.success(
        { id: saved.id ?? alertId, active: saved.active },
        "Job alert updated",
      );
    } catch (error) {
      this.logger.error("Update job alert failed", error);
      return ResponseBuilder.internalError("Failed to update job alert");
    }
  }
}
