import { Injectable } from "@nestjs/common";
import { PostStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import {
  ResponseBuilder,
  createAlreadyExistsError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Page } from "../entities/page.entity";
import { PageData } from "../interface/page.interface";
import { CreatePageDto } from "@/presentation/content/dto/page.dto";

export interface CreatePageInput extends CreatePageDto {}

@Injectable()
export class CreatePageUseCase {
  private readonly logger = new StructuredLogger(CreatePageUseCase.name);

  constructor(private readonly pageRepo: PageRepository) {}

  async execute(data: CreatePageInput): Promise<IApiResponse<PageData>> {
    try {
      const slug = (data.slug ?? "").trim().toLowerCase().replace(/\s+/g, "-");

      if (!slug) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Page",
            "slug",
            "A valid slug is required",
          ),
        );
      }

      const existing = await this.pageRepo.findBySlug(slug);
      if (existing) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Page",
            "slug",
            "A page with this slug already exists.",
          ),
        );
      }

      const status = data.status ?? PostStatus.PUBLISHED;

      const entity = Page.create({
        slug,
        title: data.title,
        hero_title: data.heroTitle,
        hero_subtitle: data.heroSubtitle,
        hero_image: data.heroImage,
        sections: data.sections ?? [],
        status,
      });

      const props = entity.snapshot();
      const saved = await this.pageRepo.create({
        slug: props.slug,
        title: props.title,
        hero_title: props.hero_title,
        hero_subtitle: props.hero_subtitle,
        hero_image: props.hero_image,
        sections: props.sections,
        status: props.status,
      });

      this.logger.info("Page created", { pageId: saved.id, slug });

      return ResponseBuilder.success(
        this.pageRepo.toDomain(saved).toJSON(),
        "Page created successfully",
      );
    } catch (error) {
      this.logger.error("Create page failed", error);
      return ResponseBuilder.internalError("Failed to create page");
    }
  }
}
