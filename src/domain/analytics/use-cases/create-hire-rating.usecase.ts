import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { HireRatingRepository } from "@/infrastructure/database/hire-rating/hire-rating.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationStatus } from "@/common";
import { HireRatingData } from "../interface/analytics.interface";
import { HireRating } from "../entities/hire-rating.entity";

export interface CreateHireRatingInput {
  applicationId: string;
  clientUserId: string;
  rating: number;
  review?: string;
}

@Injectable()
export class CreateHireRatingUseCase {
  private readonly logger = new StructuredLogger(CreateHireRatingUseCase.name);

  constructor(
    private readonly hireRatingRepo: HireRatingRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(
    data: CreateHireRatingInput,
  ): Promise<IApiResponse<HireRatingData>> {
    try {
      const application = await this.applicationRepo.findByIdDomain(
        data.applicationId,
      );
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      if (application.status !== ApplicationStatus.ACCEPTED) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Only accepted applications can be rated for quality of hire",
          ),
        );
      }

      const client = await this.clientProfileRepo.findByUserId(
        data.clientUserId,
      );
      if (!client) {
        return ResponseBuilder.error(
          createNotFoundError("Client profile", "user"),
        );
      }

      const job = await this.jobRepo.findById(application.job_id);
      if (!job || job.client_profile_id !== client.id) {
        return ResponseBuilder.error(
          createBadRequestError("Application does not belong to your jobs"),
        );
      }

      const existing = await this.hireRatingRepo.findByApplication(
        data.applicationId,
      );
      if (existing) {
        return ResponseBuilder.error(
          createBadRequestError("This application has already been rated"),
        );
      }

      const rating = HireRating.create({
        application_id: application.id,
        job_id: application.job_id,
        talent_profile_id: application.talent_profile_id,
        client_profile_id: client.id,
        rating: data.rating,
        review: data.review?.trim() || undefined,
      });

      const saved = await this.hireRatingRepo.createFromDomain(rating);

      this.logger.info("Hire rating created", {
        id: saved.id,
        applicationId: data.applicationId,
        clientProfileId: client.id,
        rating: data.rating,
      });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Hire rating created successfully",
      );
    } catch (error) {
      this.logger.error("Create hire rating failed", error);
      return ResponseBuilder.internalError("Failed to create hire rating");
    }
  }
}
