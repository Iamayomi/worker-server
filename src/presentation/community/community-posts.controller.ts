import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { Public, HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  CreateCommunityPostUseCase,
  ListCommunityPostsUseCase,
  GetCommunityPostUseCase,
  UpdateCommunityPostUseCase,
  DeleteCommunityPostUseCase,
  LikeCommunityPostUseCase,
  UnlikeCommunityPostUseCase,
  CreateCommunityCommentUseCase,
  ListCommunityCommentsUseCase,
  DeleteCommunityCommentUseCase,
} from "@/domain/community/use-cases";
import {
  CreateCommunityPostDto,
  UpdateCommunityPostDto,
  CommunityPostParamsDto,
  ListPostsQueryDto,
} from "./dto/post.dto";
import { CommunityIdParamsDto } from "./dto/community.dto";
import {
  CreateCommentDto,
  CommentParamsDto,
  ListCommentsQueryDto,
} from "./dto/comment.dto";

@ApiTags("Community Posts")
@Controller("communities/:communityId/posts")
@UseGuards(BearerTokenGuard)
export class CommunityPostsController {
  constructor(
    private readonly createPost: CreateCommunityPostUseCase,
    private readonly listPosts: ListCommunityPostsUseCase,
    private readonly getPost: GetCommunityPostUseCase,
    private readonly updatePost: UpdateCommunityPostUseCase,
    private readonly deletePost: DeleteCommunityPostUseCase,
    private readonly likePost: LikeCommunityPostUseCase,
    private readonly unlikePost: UnlikeCommunityPostUseCase,
    private readonly createComment: CreateCommunityCommentUseCase,
    private readonly listCommentsUseCase: ListCommunityCommentsUseCase,
    private readonly deleteComment: DeleteCommunityCommentUseCase,
  ) {}

  @Public()
  @Get()
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List posts in a community" })
  async list(
    @Param() params: CommunityIdParamsDto,
    @Query() query: ListPostsQueryDto,
    @HttpUser() user?: UserContext,
  ) {
    return this.listPosts.execute({
      communityId: params.communityId,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
      authorId: query.authorId,
      viewerId: user?.userId,
      roles: user?.roles,
    });
  }

  @Public()
  @Get(":postId")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a post in a community" })
  async get(
    @Param() params: CommunityPostParamsDto,
    @HttpUser() user?: UserContext,
  ) {
    return this.getPost.execute({
      communityId: params.communityId,
      postId: params.postId,
      viewerId: user?.userId,
      roles: user?.roles,
    });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create a post in a community" })
  @ApiBody({ type: CreateCommunityPostDto })
  async create(
    @Param() params: CommunityIdParamsDto,
    @Body() dto: CreateCommunityPostDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createPost.execute({
      communityId: params.communityId,
      content: dto.content,
      mediaUrls: dto.mediaUrls,
      authorId: user.userId,
      roles: user.roles,
    });
  }

  @Patch(":postId")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update a post (author or moderator only)" })
  @ApiBody({ type: UpdateCommunityPostDto })
  async update(
    @Param() params: CommunityPostParamsDto,
    @Body() dto: UpdateCommunityPostDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updatePost.execute({
      communityId: params.communityId,
      postId: params.postId,
      content: dto.content,
      mediaUrls: dto.mediaUrls,
      actorId: user.userId,
      roles: user.roles,
    });
  }

  @Delete(":postId")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Delete a post (author or moderator only)" })
  async remove(
    @Param() params: CommunityPostParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deletePost.execute({
      communityId: params.communityId,
      postId: params.postId,
      actorId: user.userId,
      roles: user.roles,
    });
  }

  @Post(":postId/like")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Like a post" })
  async like(
    @Param() params: CommunityPostParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.likePost.execute({
      postId: params.postId,
      userId: user.userId,
    });
  }

  @Post(":postId/unlike")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Unlike a post" })
  async unlike(
    @Param() params: CommunityPostParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.unlikePost.execute({
      postId: params.postId,
      userId: user.userId,
    });
  }

  @Post(":postId/comments")
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Comment on a post" })
  @ApiBody({ type: CreateCommentDto })
  async addComment(
    @Param() params: CommunityPostParamsDto,
    @Body() dto: CreateCommentDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createComment.execute({
      communityId: params.communityId,
      postId: params.postId,
      content: dto.content,
      authorId: user.userId,
    });
  }

  @Public()
  @Get(":postId/comments")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List comments on a post" })
  async listComments(
    @Param() params: CommunityPostParamsDto,
    @Query() query: ListCommentsQueryDto,
    @HttpUser() user?: UserContext,
  ) {
    return this.listCommentsUseCase.execute({
      communityId: params.communityId,
      postId: params.postId,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
      viewerId: user?.userId,
      roles: user?.roles,
    });
  }

  @Delete(":postId/comments/:commentId")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Delete a comment (author or moderator only)" })
  async removeComment(
    @Param() params: CommentParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deleteComment.execute({
      communityId: params.communityId,
      postId: params.postId,
      commentId: params.commentId,
      actorId: user.userId,
      roles: user.roles,
    });
  }
}
