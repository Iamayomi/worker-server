import { Injectable } from "@nestjs/common";
import { ContentStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PageData } from "../interface/page.interface";

export interface GetPageInput {
  slug: string;
}

@Injectable()
export class GetPageUseCase {
  private readonly logger = new StructuredLogger(GetPageUseCase.name);

  constructor(private readonly pageRepo: PageRepository) {}

  async execute(data: GetPageInput): Promise<IApiResponse<PageData>> {
    try {
      const entity = await this.pageRepo.findBySlug(data.slug);
      if (
        !entity ||
        entity.deleted_at ||
        entity.status !== ContentStatus.PUBLISHED
      ) {
        return ResponseBuilder.error(createNotFoundError("Page", "slug"));
      }

      return ResponseBuilder.success(
        this.pageRepo.toDomain(entity).toJSON(),
        "Page retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get page failed", error);
      return ResponseBuilder.internalError("Failed to retrieve page");
    }
  }
}
