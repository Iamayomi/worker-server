import { Injectable } from "@nestjs/common";
import { PostStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/content/post.repository";
import {
  ResponseBuilder,
  createAlreadyExistsError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Post } from "../entities/post.entity";
import { PostData } from "../interface/post.interface";
import { CreatePostDto } from "@/presentation/content/dto/post.dto";

export interface CreatePostInput extends CreatePostDto {
  authorId?: string;
}

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);
}

@Injectable()
export class CreatePostUseCase {
  private readonly logger = new StructuredLogger(CreatePostUseCase.name);

  constructor(private readonly postRepo: PostRepository) {}

  async execute(data: CreatePostInput): Promise<IApiResponse<PostData>> {
    try {
      const slug =
        (data.slug && data.slug.trim()) || slugify(data.title || "");

      if (!slug) {
        return ResponseBuilder.error(
          createAlreadyExistsError("Post", "slug", "A valid slug is required"),
        );
      }

      const existing = await this.postRepo.findBySlug(slug);
      if (existing) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Post",
            "slug",
            "A post with this slug already exists. Choose a different title or slug.",
          ),
        );
      }

      const status = data.status ?? PostStatus.DRAFT;
      const publishedAt =
        status === PostStatus.PUBLISHED ? new Date() : undefined;

      const entity = Post.create({
        title: data.title,
        slug,
        excerpt: data.excerpt,
        content: data.content,
        cover_image: data.coverImage,
        category: data.category,
        tags: data.tags ?? [],
        status,
        author_id: data.authorId,
        published_at: publishedAt,
      });

      const props = entity.snapshot();
      const saved = await this.postRepo.create({
        title: props.title,
        slug: props.slug,
        excerpt: props.excerpt,
        content: props.content,
        cover_image: props.cover_image,
        category: props.category,
        tags: props.tags,
        status: props.status,
        author_id: props.author_id,
        published_at: props.published_at,
      });

      this.logger.info("Post created", { postId: saved.id, slug });

      return ResponseBuilder.success(
        this.postRepo.toDomain(saved).toJSON(),
        "Post created successfully",
      );
    } catch (error) {
      this.logger.error("Create post failed", error);
      return ResponseBuilder.internalError("Failed to create post");
    }
  }
}
