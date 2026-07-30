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
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiBody,
  ApiQuery,
} from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public, HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { CreateCommentUseCase } from "@/domain/community/use-cases/create-comment.usecase";
import { ListCommentsUseCase } from "@/domain/community/use-cases/list-comments.usecase";
import { UpdateCommentUseCase } from "@/domain/community/use-cases/update-comment.usecase";
import { DeleteCommentUseCase } from "@/domain/community/use-cases/delete-comment.usecase";
import {
  CreateCommentDto,
  UpdateCommentDto,
  PostIdParamDto,
  CommentIdParamsDto,
  ListCommentsQueryDto,
} from "../dto/community.dto";

@ApiTags("Community Comments")
@Controller("communities/:communityId/posts/:postId/comments")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class CommentController {
  constructor(
    private readonly createCommentUseCase: CreateCommentUseCase,
    private readonly listCommentsUseCase: ListCommentsUseCase,
    private readonly updateCommentUseCase: UpdateCommentUseCase,
    private readonly deleteCommentUseCase: DeleteCommentUseCase,
  ) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List comments on a post" })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  async list(
    @Param() params: PostIdParamDto,
    @Query() query: ListCommentsQueryDto,
  ) {
    return this.listCommentsUseCase.execute({
      postId: params.postId,
      page: query.page,
      limit: query.limit,
    });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a comment" })
  @ApiBody({ type: CreateCommentDto })
  async create(
    @Param() params: PostIdParamDto,
    @Body() dto: CreateCommentDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createCommentUseCase.execute({
      postId: params.postId,
      authorId: user.userId,
      content: dto.content,
    });
  }

  @Patch(":commentId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a comment" })
  @ApiBody({ type: UpdateCommentDto })
  async update(
    @Param() params: CommentIdParamsDto,
    @Body() dto: UpdateCommentDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateCommentUseCase.execute({
      id: params.commentId,
      userId: user.userId,
      content: dto.content,
    });
  }

  @Delete(":commentId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a comment" })
  async delete(
    @Param() params: CommentIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deleteCommentUseCase.execute({
      id: params.commentId,
      userId: user.userId,
    });
  }
}
