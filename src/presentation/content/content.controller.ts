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
import { CreateArticleUseCase } from "@/domain/content/use-cases/create-article.usecase";
import { UpdateArticleUseCase } from "@/domain/content/use-cases/update-article.usecase";
import { DeleteArticleUseCase } from "@/domain/content/use-cases/delete-article.usecase";
import { GetArticleUseCase } from "@/domain/content/use-cases/get-article.usecase";
import { GetArticleByIdUseCase } from "@/domain/content/use-cases/get-article-by-id.usecase";
import { ListArticlesUseCase } from "@/domain/content/use-cases/list-articles.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { Public, HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UserRole } from "@/common";
import {
  CreateArticleDto,
  UpdateArticleDto,
  ListArticlesQueryDto,
  ArticleIdParamsDto,
  ArticleSlugParamsDto,
} from "./dto/article.dto";

@ApiTags("Content")
@Controller("content/articles")
@UseGuards(BearerTokenGuard)
export class ContentController {
  constructor(
    private readonly createArticleUseCase: CreateArticleUseCase,
    private readonly updateArticleUseCase: UpdateArticleUseCase,
    private readonly deleteArticleUseCase: DeleteArticleUseCase,
    private readonly getArticleUseCase: GetArticleUseCase,
    private readonly getArticleByIdUseCase: GetArticleByIdUseCase,
    private readonly listArticlesUseCase: ListArticlesUseCase,
  ) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List published articles",
    description:
      "Returns published content articles with optional filters. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Articles retrieved successfully",
  })
  async listArticles(@Query() query: ListArticlesQueryDto) {
    return this.listArticlesUseCase.execute(query);
  }

  @Get("admin")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List all articles (admin only)",
    description:
      "Returns articles across all statuses, including drafts. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Articles retrieved successfully",
  })
  async listAllArticles(@Query() query: ListArticlesQueryDto) {
    return this.listArticlesUseCase.execute({
      ...query,
      includeUnpublished: true,
    });
  }

  @Public()
  @Get("by-slug/:slug")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get an article by slug",
    description:
      "Retrieves a single published article by its slug. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Article retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Article not found",
  })
  async getArticleBySlug(@Param() params: ArticleSlugParamsDto) {
    return this.getArticleUseCase.execute({ slug: params.slug });
  }

  @Get(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get an article by id (admin only)",
    description:
      "Retrieves a single content article by its id across all statuses, including drafts. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Article retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Article not found",
  })
  async getArticleById(@Param() params: ArticleIdParamsDto) {
    return this.getArticleByIdUseCase.execute({ id: params.id });
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Create an article (admin only)",
    description: "Creates a new content article. Restricted to admin roles.",
  })
  @ApiBody({ type: CreateArticleDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Article created successfully",
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "An article with this slug already exists",
  })
  async createArticle(
    @Body() dto: CreateArticleDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createArticleUseCase.execute({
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
    summary: "Update an article (admin only)",
    description:
      "Updates an existing content article. Only provided fields are patched.",
  })
  @ApiBody({ type: UpdateArticleDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Article updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Article not found",
  })
  async updateArticle(
    @Param() params: ArticleIdParamsDto,
    @Body() dto: UpdateArticleDto,
  ) {
    return this.updateArticleUseCase.execute({ id: params.id, ...dto });
  }

  @Delete(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Delete an article (admin only)",
    description: "Soft-deletes a content article. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Article deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Article not found",
  })
  async deleteArticle(@Param() params: ArticleIdParamsDto) {
    return this.deleteArticleUseCase.execute({ id: params.id });
  }
}
