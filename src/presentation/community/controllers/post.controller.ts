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
  ApiResponse,
  ApiBody,
  ApiQuery,
} from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public, HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { CreatePostUseCase } from "@/domain/community/use-cases/create-post.usecase";
import { ListPostsUseCase } from "@/domain/community/use-cases/list-posts.usecase";
import { UpdatePostUseCase } from "@/domain/community/use-cases/update-post.usecase";
import { DeletePostUseCase } from "@/domain/community/use-cases/delete-post.usecase";
import {
  CreatePostDto,
  UpdatePostDto,
  CommunityIdParamDto,
  PostIdParamsDto,
  ListPostsQueryDto,
} from "../dto/community.dto";

@ApiTags("Community Posts")
@Controller("communities/:communityId/posts")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class PostController {
  constructor(
    private readonly createPostUseCase: CreatePostUseCase,
    private readonly listPostsUseCase: ListPostsUseCase,
    private readonly updatePostUseCase: UpdatePostUseCase,
    private readonly deletePostUseCase: DeletePostUseCase,
  ) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List posts in a community" })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  async list(
    @Param() params: CommunityIdParamDto,
    @Query() query: ListPostsQueryDto,
  ) {
    return this.listPostsUseCase.execute({
      communityId: params.communityId,
      page: query.page,
      limit: query.limit,
    });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a post" })
  @ApiBody({ type: CreatePostDto })
  async create(
    @Param() params: CommunityIdParamDto,
    @Body() dto: CreatePostDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createPostUseCase.execute({
      ...dto,
      communityId: params.communityId,
      authorId: user.userId,
    });
  }

  @Patch(":postId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a post" })
  @ApiBody({ type: UpdatePostDto })
  async update(
    @Param() params: PostIdParamsDto,
    @Body() dto: UpdatePostDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updatePostUseCase.execute({
      id: params.postId,
      userId: user.userId,
      ...dto,
    });
  }

  @Delete(":postId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a post" })
  async delete(
    @Param() params: PostIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deletePostUseCase.execute({
      id: params.postId,
      userId: user.userId,
    });
  }
}
