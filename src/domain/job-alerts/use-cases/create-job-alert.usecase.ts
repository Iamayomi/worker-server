import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobAlertRepository } from "@/infrastructure/database/job-alerts/job-alert.repository";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobAlert } from "../entities/job-alert.entity";
import {
  CreateJobAlertInput,
  JobAlertData,
} from "../interface/job-alert.interface";

@Injectable()
export class CreateJobAlertUseCase {
  private readonly logger = new StructuredLogger(CreateJobAlertUseCase.name);

  constructor(private readonly jobAlertRepo: JobAlertRepository) {}

  async execute(
    input: CreateJobAlertInput,
  ): Promise<IApiResponse<JobAlertData>> {
    try {
      const role = input.role?.trim() ?? "";
      const location = input.location?.trim() ?? "";
      const skills = (input.skills ?? [])
        .map(skill => skill.trim())
        .filter(Boolean);

      if (!role && !location && skills.length === 0) {
        return ResponseBuilder.error(
          createBadRequestError(
            "A job alert needs at least a role, a location, or a skill",
            "role",
          ),
        );
      }

      const alert = await this.jobAlertRepo.createFromDomain(
        JobAlert.create({
          user_id: input.user_id,
          role: role || null,
          location: location || null,
          country: input.country?.trim() || null,
          salary_min: input.salary_min ?? null,
          currency: input.currency?.trim().toUpperCase() || null,
          skills,
          active: input.active ?? true,
        }),
      );

      return ResponseBuilder.success(alert.toJSON(), "Job alert created");
    } catch (error) {
      this.logger.error("Create job alert failed", error);
      return ResponseBuilder.internalError("Failed to create job alert");
    }
  }
}
