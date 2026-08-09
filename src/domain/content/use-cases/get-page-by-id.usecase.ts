import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PageData } from "../interface/page.interface";

export interface GetPageByIdInput {
  id: string;
}

@Injectable()
export class GetPageByIdUseCase {
  private readonly logger = new StructuredLogger(GetPageByIdUseCase.name);

  constructor(private readonly pageRepo: PageRepository) {}

  async execute(data: GetPageByIdInput): Promise<IApiResponse<PageData>> {
    try {
      const entity = await this.pageRepo.findById(data.id);
      if (!entity || entity.deleted_at) {
        return ResponseBuilder.error(createNotFoundError("Page", "id"));
      }

      return ResponseBuilder.success(
        this.pageRepo.toDomain(entity).toJSON(),
        "Page retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get page by id failed", error);
      return ResponseBuilder.internalError("Failed to retrieve page");
    }
  }
}
