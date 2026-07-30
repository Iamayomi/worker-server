import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/community/post.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { Post } from "../entities/post.entity";
import { CreatePostData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder, createForbiddenError } from "@/common/responses";

interface CreatePostInput {
  communityId: string;
  authorId: string;
  title: string;
  content: string;
  mediaUrls?: string[];
}

@Injectable()
export class CreatePostUseCase {
  private readonly logger = new StructuredLogger(CreatePostUseCase.name);

  constructor(
    private readonly postRepo: PostRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(data: CreatePostInput): Promise<IApiResponse<CreatePostData>> {
    try {
      const membership = await this.memberRepo.findByUserIdAndCommunityId(
        data.authorId,
        data.communityId,
      );
      if (!membership)
        return ResponseBuilder.error(
          createForbiddenError("Not a member of this community"),
        );

      const post = Post.create({
        community_id: data.communityId,
        author_id: data.authorId,
        title: data.title,
        content: data.content,
        media_urls: data.mediaUrls,
      });
      const saved = await this.postRepo.create(post.snapshot());
      return ResponseBuilder.success(
        { id: saved.id },
        "Post created successfully",
      );
    } catch (error) {
      this.logger.error("Failed to create post", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to create post");
    }
  }
}
