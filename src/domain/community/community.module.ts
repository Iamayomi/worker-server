import { Module } from "@nestjs/common";
import { CreateCommunityUseCase } from "./use-cases/create-community.usecase";
import { GetCommunityUseCase } from "./use-cases/get-community.usecase";
import { ListCommunitiesUseCase } from "./use-cases/list-communities.usecase";
import { UpdateCommunityUseCase } from "./use-cases/update-community.usecase";
import { DeleteCommunityUseCase } from "./use-cases/delete-community.usecase";
import { JoinCommunityUseCase } from "./use-cases/join-community.usecase";
import { LeaveCommunityUseCase } from "./use-cases/leave-community.usecase";
import { CreatePostUseCase } from "./use-cases/create-post.usecase";
import { ListPostsUseCase } from "./use-cases/list-posts.usecase";
import { UpdatePostUseCase } from "./use-cases/update-post.usecase";
import { DeletePostUseCase } from "./use-cases/delete-post.usecase";
import { CreateCommentUseCase } from "./use-cases/create-comment.usecase";
import { ListCommentsUseCase } from "./use-cases/list-comments.usecase";
import { DeleteCommentUseCase } from "./use-cases/delete-comment.usecase";
import { UpdateCommentUseCase } from "./use-cases/update-comment.usecase";
import { GetFeedUseCase } from "./use-cases/get-feed.usecase";

@Module({
  providers: [
    CreateCommunityUseCase,
    GetCommunityUseCase,
    ListCommunitiesUseCase,
    UpdateCommunityUseCase,
    DeleteCommunityUseCase,
    JoinCommunityUseCase,
    LeaveCommunityUseCase,
    CreatePostUseCase,
    ListPostsUseCase,
    UpdatePostUseCase,
    DeletePostUseCase,
    CreateCommentUseCase,
    ListCommentsUseCase,
    DeleteCommentUseCase,
    UpdateCommentUseCase,
    GetFeedUseCase,
  ],
  exports: [
    CreateCommunityUseCase,
    GetCommunityUseCase,
    ListCommunitiesUseCase,
    UpdateCommunityUseCase,
    DeleteCommunityUseCase,
    JoinCommunityUseCase,
    LeaveCommunityUseCase,
    CreatePostUseCase,
    ListPostsUseCase,
    UpdatePostUseCase,
    DeletePostUseCase,
    CreateCommentUseCase,
    ListCommentsUseCase,
    DeleteCommentUseCase,
    UpdateCommentUseCase,
    GetFeedUseCase,
  ],
})
export class CommunityModule {}
