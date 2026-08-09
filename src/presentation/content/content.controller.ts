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
} from "@nestjs/swagger";
import { CreatePostUseCase } from "@/domain/content/use-cases/create-post.usecase";
import { UpdatePostUseCase } from "@/domain/content/use-cases/update-post.usecase";
import { DeletePostUseCase } from "@/domain/content/use-cases/delete-post.usecase";
import { GetPostUseCase } from "@/domain/content/use-cases/get-post.usecase";
import { GetPostByIdUseCase } from "@/domain/content/use-cases/get-post-by-id.usecase";
import { ListPostsUseCase } from "@/domain/content/use-cases/list-posts.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { Public, HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UserRole } from "@/common";
import {
  CreatePostDto,
  UpdatePostDto,
  ListPostsQueryDto,
  PostIdParamsDto,
  PostSlugParamsDto,
} from "./dto/post.dto";

@ApiTags("Content")
@Controller("content/posts")
@UseGuards(BearerTokenGuard)
export class ContentController {
  constructor(
    private readonly createPostUseCase: CreatePostUseCase,
    private readonly updatePostUseCase: UpdatePostUseCase,
    private readonly deletePostUseCase: DeletePostUseCase,
    private readonly getPostUseCase: GetPostUseCase,
    private readonly getPostByIdUseCase: GetPostByIdUseCase,
    private readonly listPostsUseCase: ListPostsUseCase,
  ) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List published posts",
    description:
      "Returns published content posts with optional filters. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Posts retrieved successfully",
  })
  async listPosts(@Query() query: ListPostsQueryDto) {
    return this.listPostsUseCase.execute(query);
  }

  @Get("admin")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List all posts (admin only)",
    description:
      "Returns posts across all statuses, including drafts. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Posts retrieved successfully",
  })
  async listAllPosts(@Query() query: ListPostsQueryDto) {
    return this.listPostsUseCase.execute({
      ...query,
      includeUnpublished: true,
    });
  }

  @Public()
  @Get("by-slug/:slug")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get a post by slug",
    description:
      "Retrieves a single published post by its slug. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Post retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Post not found",
  })
  async getPostBySlug(@Param() params: PostSlugParamsDto) {
    return this.getPostUseCase.execute({ slug: params.slug });
  }

  @Get(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get a post by id (admin only)",
    description:
      "Retrieves a single content post by its id across all statuses, including drafts. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Post retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Post not found",
  })
  async getPostById(@Param() params: PostIdParamsDto) {
    return this.getPostByIdUseCase.execute({ id: params.id });
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Create a post (admin only)",
    description: "Creates a new content post. Restricted to admin roles.",
  })
  @ApiBody({ type: CreatePostDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Post created successfully",
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "A post with this slug already exists",
  })
  async createPost(@Body() dto: CreatePostDto, @HttpUser() user: UserContext) {
    return this.createPostUseCase.execute({
      ...dto,
      authorId: user.userId,
    });
  }

  @Patch(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Update a post (admin only)",
    description:
      "Updates an existing content post. Only provided fields are patched.",
  })
  @ApiBody({ type: UpdatePostDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Post updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Post not found",
  })
  async updatePost(
    @Param() params: PostIdParamsDto,
    @Body() dto: UpdatePostDto,
  ) {
    return this.updatePostUseCase.execute({ id: params.id, ...dto });
  }

  @Delete(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Delete a post (admin only)",
    description: "Soft-deletes a content post. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Post deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Post not found",
  })
  async deletePost(@Param() params: PostIdParamsDto) {
    return this.deletePostUseCase.execute({ id: params.id });
  }
}
