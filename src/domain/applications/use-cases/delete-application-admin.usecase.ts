import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class DeleteApplicationAdminUseCase {
  private readonly logger = new StructuredLogger(
    DeleteApplicationAdminUseCase.name,
  );

  constructor(
    private readonly applicationRepo: ApplicationRepository,
  ) {}

  async execute(data: { id: string }): Promise<IApiResponse<null>> {
    try {
      const application = await this.applicationRepo.findById(data.id);
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      await this.applicationRepo.softDelete(data.id);
      this.logger.info("Application deleted by admin", { id: data.id });
      return ResponseBuilder.success(null, "Application deleted successfully");
    } catch (error) {
      this.logger.error("Admin delete application failed", error);
      return ResponseBuilder.internalError("Failed to delete application");
    }
  }
}
