import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import {
  ResponseBuilder,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface DeletePageInput {
  id: string;
}

@Injectable()
export class DeletePageUseCase {
  private readonly logger = new StructuredLogger(DeletePageUseCase.name);

  constructor(private readonly pageRepo: PageRepository) {}

  async execute(
    data: DeletePageInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const existing = await this.pageRepo.findById(data.id);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Page", "id"));
      }

      const deleted = await this.pageRepo.softDelete(data.id);
      if (!deleted) {
        return ResponseBuilder.error(createNotFoundError("Page", "id"));
      }

      this.logger.info("Page deleted", { pageId: data.id });

      return ResponseBuilder.success(
        { message: "Page deleted successfully" },
        "Page deleted successfully",
      );
    } catch (error) {
      this.logger.error("Delete page failed", error);
      return ResponseBuilder.internalError("Failed to delete page");
    }
  }
}
