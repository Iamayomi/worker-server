import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/community/post.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityRole } from "@/infrastructure/database/community/community-member.entity";
import { DeletePostData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder, createNotFoundError, createForbiddenError } from "@/common/responses";

interface DeletePostInput {
  id: string;
  userId: string;
}

@Injectable()
export class DeletePostUseCase {
  private readonly logger = new StructuredLogger(DeletePostUseCase.name);

  constructor(
    private readonly postRepo: PostRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(data: DeletePostInput): Promise<IApiResponse<DeletePostData>> {
    try {
      const postEntity = await this.postRepo.findById(data.id);
      if (!postEntity) return ResponseBuilder.error(createNotFoundError("Post", "id"));
      const post = this.postRepo.toDomain(postEntity);

      if (post.authorId !== data.userId) {
        const membership = await this.memberRepo.findByUserIdAndCommunityId(data.userId, post.communityId);
        if (!membership || (membership.role !== CommunityRole.ADMIN && membership.role !== CommunityRole.MODERATOR)) {
          return ResponseBuilder.error(createForbiddenError("Not authorized to delete this post"));
        }
      }

      await this.postRepo.delete(data.id);
      return ResponseBuilder.success({ success: true }, "Post deleted successfully");
    } catch (error) {
      this.logger.error("Failed to delete post", { error: error instanceof Error ? error.message : "Unknown error" });
      return ResponseBuilder.error("Failed to delete post");
    }
  }
}
