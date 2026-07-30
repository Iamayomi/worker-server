import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/community/post.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityRole } from "@/infrastructure/database/community/community-member.entity";
import { UpdatePostData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder, createNotFoundError, createForbiddenError } from "@/common/responses";

interface UpdatePostInput {
  id: string;
  userId: string;
  title?: string;
  content?: string;
  mediaUrls?: string[];
}

@Injectable()
export class UpdatePostUseCase {
  private readonly logger = new StructuredLogger(UpdatePostUseCase.name);

  constructor(
    private readonly postRepo: PostRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(data: UpdatePostInput): Promise<IApiResponse<UpdatePostData>> {
    try {
      const postEntity = await this.postRepo.findById(data.id);
      if (!postEntity) return ResponseBuilder.error(createNotFoundError("Post", "id"));

      const post = this.postRepo.toDomain(postEntity);

      if (post.authorId !== data.userId) {
        const membership = await this.memberRepo.findByUserIdAndCommunityId(data.userId, post.communityId);
        if (!membership || (membership.role !== CommunityRole.ADMIN && membership.role !== CommunityRole.MODERATOR)) {
          return ResponseBuilder.error(createForbiddenError("Not authorized to update this post"));
        }
      }

      const patch: Partial<{ title: string; content: string; media_urls: string[] }> = {};
      if (data.title !== undefined) patch.title = data.title;
      if (data.content !== undefined) patch.content = data.content;
      if (data.mediaUrls !== undefined) patch.media_urls = data.mediaUrls;

      const updated = post.update(patch);
      const saved = await this.postRepo.save(updated);

      this.logger.info("Post updated", { id: data.id });

      return ResponseBuilder.success(saved.toJSON(), "Post updated successfully");
    } catch (error) {
      this.logger.error("Failed to update post", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to update post");
    }
  }
}
