import { Injectable } from "@nestjs/common";
import { ApplicationStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationIdParamsDto } from "@/presentation/applications/dto/application.dto";

/**
 * WithdrawApplicationUseCase
 * Withdraws a job application (talent only)
 * Validates talent ownership and sets status to WITHDRAWN
 */
@Injectable()
export class WithdrawApplicationUseCase {
  private readonly logger = new StructuredLogger(
    WithdrawApplicationUseCase.name,
  );

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly applicationRepo: ApplicationRepository,
  ) {}

  async execute(
    data: ApplicationIdParamsDto & { userId: string },
  ): Promise<IApiResponse<null>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Talent", "userId"));
      }

      const application = await this.applicationRepo.findByIdDomain(data.id);
      if (!application || application.talent_id !== profile.id) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      const updated = application.update({
        status: ApplicationStatus.WITHDRAWN,
      });
      await this.applicationRepo.save(updated);

      this.logger.info("Application withdrawn", { id: data.id });

      return ResponseBuilder.success(
        null,
        "Application withdrawn successfully",
      );
    } catch (error) {
      this.logger.error("Withdraw application failed", error);
      return ResponseBuilder.internalError("Failed to withdraw application");
    }
  }
}
