import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommentRepository } from "@/infrastructure/database/community/comment.repository";
import { PostRepository } from "@/infrastructure/database/community/post.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { Comment } from "../entities/comment.entity";
import { CreateCommentData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";

interface CreateCommentInput {
  postId: string;
  authorId: string;
  content: string;
}

@Injectable()
export class CreateCommentUseCase {
  private readonly logger = new StructuredLogger(CreateCommentUseCase.name);

  constructor(
    private readonly commentRepo: CommentRepository,
    private readonly postRepo: PostRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: CreateCommentInput,
  ): Promise<IApiResponse<CreateCommentData>> {
    try {
      const postEntity = await this.postRepo.findById(data.postId);

      if (!postEntity)
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      const post = this.postRepo.toDomain(postEntity);

      const membership = await this.memberRepo.findByUserIdAndCommunityId(
        data.authorId,
        post.communityId,
      );
      if (!membership)
        return ResponseBuilder.error(
          createForbiddenError("Not a member of this community"),
        );

      const comment = Comment.create({
        post_id: data.postId,
        author_id: data.authorId,
        content: data.content,
      });

      const saved = await this.commentRepo.create(comment.snapshot());

      return ResponseBuilder.success(
        { id: saved.id },
        "Comment created successfully",
      );
    } catch (error) {
      this.logger.error("Failed to create comment", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to create comment");
    }
  }
}
