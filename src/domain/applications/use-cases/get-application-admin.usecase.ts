import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ApplicationViewService } from "../policies/application.policy";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationData } from "../interface/application.interface";

@Injectable()
export class GetApplicationAdminUseCase {
  private readonly logger = new StructuredLogger(
    GetApplicationAdminUseCase.name,
  );

  constructor(
    private readonly applicationRepo: ApplicationRepository,
    private readonly viewService: ApplicationViewService,
  ) {}

  async execute(data: { id: string }): Promise<IApiResponse<ApplicationData>> {
    try {
      const application = await this.applicationRepo.findByIdDomain(data.id);
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      const events = await this.applicationRepo.findEventsByApplicationId(
        application.id,
      );
      const [jobSide, talentSide] = await Promise.all([
        this.viewService.forTalent(application, events),
        this.viewService.forClient(application, events),
      ]);

      return ResponseBuilder.success({
        ...jobSide,
        talent: talentSide.talent,
      });
    } catch (error) {
      this.logger.error("Admin get application failed", error);
      return ResponseBuilder.internalError("Failed to retrieve application");
    }
  }
}
