import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationData } from "../interface/application.interface";

interface ListApplicationsInput {
  userId: string;
  jobId?: string;
}

/**
 * ListApplicationsUseCase
 * Lists applications for a job (client) or by the talent (talent)
 * Resolves the authenticated user's role to determine listing strategy
 */
@Injectable()
export class ListApplicationsUseCase {
  private readonly logger = new StructuredLogger(ListApplicationsUseCase.name);

  constructor(
    private readonly applicationRepo: ApplicationRepository,
    private readonly talentRepo: TalentRepository,
    private readonly clientRepo: ClientRepository,
  ) {}

  async execute(
    data: ListApplicationsInput,
  ): Promise<IApiResponse<ApplicationData[]>> {
    try {
      const talent = await this.talentRepo.findByUserId(data.userId);
      if (talent) {
        const apps = await this.applicationRepo.findByTalentIdSerialized(talent.id);
        return ResponseBuilder.success(
          apps,
          "Applications retrieved successfully",
        );
      }

      const client = await this.clientRepo.findByUserId(data.userId);
      if (client) {
        if (data.jobId) {
          const apps = await this.applicationRepo.findByJobIdSerialized(data.jobId);
          return ResponseBuilder.success(
            apps,
            "Applications retrieved successfully",
          );
        }
      }

      return ResponseBuilder.error(createNotFoundError("Profile", "userId"));
    } catch (error) {
      this.logger.error("List applications failed", error);
      return ResponseBuilder.internalError("Failed to retrieve applications");
    }
  }
}
