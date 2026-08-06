import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AnalyticsPreferencesData } from "../interface/analytics.interface";

export interface GetAnalyticsPreferencesInput {
  userId: string;
}

@Injectable()
export class GetAnalyticsPreferencesUseCase {
  private readonly logger = new StructuredLogger(
    GetAnalyticsPreferencesUseCase.name,
  );

  constructor(private readonly userRepo: UserRepository) {}

  async execute(
    data: GetAnalyticsPreferencesInput,
  ): Promise<IApiResponse<AnalyticsPreferencesData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      return ResponseBuilder.success(
        {
          weekly_email_opt_in: user.snapshot().analytics_email_opt_in ?? false,
        },
        "Analytics preferences retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get analytics preferences failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve analytics preferences",
      );
    }
  }
}
