import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationData } from "../interface/application.interface";

interface GetApplicationInput {
  id: string;
}

/**
 * GetApplicationUseCase
 * Retrieves a single application by ID
 * Returns the domain entity as JSON or a not-found error
 */
@Injectable()
export class GetApplicationUseCase {
  private readonly logger = new StructuredLogger(GetApplicationUseCase.name);

  constructor(private readonly applicationRepo: ApplicationRepository) {}

  async execute(
    data: GetApplicationInput,
  ): Promise<IApiResponse<ApplicationData>> {
    try {
      const application = await this.applicationRepo.findByIdDomain(data.id);
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      return ResponseBuilder.success(
        application.toJSON(),
        "Application retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get application failed", error);
      return ResponseBuilder.internalError("Failed to retrieve application");
    }
  }
}
