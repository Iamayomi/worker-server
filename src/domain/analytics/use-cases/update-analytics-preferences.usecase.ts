import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AnalyticsPreferencesData } from "../interface/analytics.interface";

export interface UpdateAnalyticsPreferencesInput {
  userId: string;
  weeklyEmailOptIn: boolean;
}

@Injectable()
export class UpdateAnalyticsPreferencesUseCase {
  private readonly logger = new StructuredLogger(
    UpdateAnalyticsPreferencesUseCase.name,
  );

  constructor(private readonly userRepo: UserRepository) {}

  async execute(
    data: UpdateAnalyticsPreferencesInput,
  ): Promise<IApiResponse<AnalyticsPreferencesData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const updated = await this.userRepo.save(
        user.update({ analytics_email_opt_in: data.weeklyEmailOptIn }),
      );

      this.logger.info("Analytics preferences updated", {
        userId: data.userId,
        weeklyEmailOptIn: data.weeklyEmailOptIn,
      });

      return ResponseBuilder.success(
        {
          weekly_email_opt_in:
            updated.snapshot().analytics_email_opt_in ?? false,
        },
        "Analytics preferences updated successfully",
      );
    } catch (error) {
      this.logger.error("Update analytics preferences failed", error);
      return ResponseBuilder.internalError(
        "Failed to update analytics preferences",
      );
    }
  }
}
