import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createAlreadyExistsError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PageData } from "../interface/page.interface";
import { UpdatePageDto } from "@/presentation/content/dto/page.dto";

export interface UpdatePageInput extends UpdatePageDto {
  id: string;
}

@Injectable()
export class UpdatePageUseCase {
  private readonly logger = new StructuredLogger(UpdatePageUseCase.name);

  constructor(private readonly pageRepo: PageRepository) {}

  async execute(data: UpdatePageInput): Promise<IApiResponse<PageData>> {
    try {
      const existing = await this.pageRepo.findById(data.id);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Page", "id"));
      }

      if (data.slug) {
        const newSlug = data.slug.trim().toLowerCase().replace(/\s+/g, "-");
        const duplicate = await this.pageRepo.findBySlugExcluding(
          newSlug,
          data.id,
        );
        if (duplicate) {
          return ResponseBuilder.error(
            createAlreadyExistsError(
              "Page",
              "slug",
              "A page with this slug already exists.",
            ),
          );
        }
      }

      const patch: Record<string, unknown> = {};
      if (data.slug !== undefined)
        patch.slug = data.slug.trim().toLowerCase().replace(/\s+/g, "-");
      if (data.title !== undefined) patch.title = data.title;
      if (data.heroTitle !== undefined) patch.hero_title = data.heroTitle;
      if (data.heroSubtitle !== undefined)
        patch.hero_subtitle = data.heroSubtitle;
      if (data.heroImage !== undefined) patch.hero_image = data.heroImage;
      if (data.sections !== undefined) patch.sections = data.sections;
      if (data.status !== undefined) patch.status = data.status;

      const updated = this.pageRepo.toDomain(existing).update(patch);
      const saved = await this.pageRepo.save(updated);

      this.logger.info("Page updated", { pageId: saved.id });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Page updated successfully",
      );
    } catch (error) {
      this.logger.error("Update page failed", error);
      return ResponseBuilder.internalError("Failed to update page");
    }
  }
}
