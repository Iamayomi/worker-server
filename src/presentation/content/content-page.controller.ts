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
import { CreatePageUseCase } from "@/domain/content/use-cases/create-page.usecase";
import { UpdatePageUseCase } from "@/domain/content/use-cases/update-page.usecase";
import { DeletePageUseCase } from "@/domain/content/use-cases/delete-page.usecase";
import { GetPageUseCase } from "@/domain/content/use-cases/get-page.usecase";
import { GetPageByIdUseCase } from "@/domain/content/use-cases/get-page-by-id.usecase";
import { ListPagesUseCase } from "@/domain/content/use-cases/list-pages.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { Public } from "@/common/decorators/auth.decorator";
import { UserRole, ContentStatus } from "@/common";
import {
  CreatePageDto,
  UpdatePageDto,
  ListPagesQueryDto,
  PageIdParamsDto,
  PageSlugParamsDto,
} from "./dto/page.dto";

@ApiTags("Content")
@Controller("content/pages")
@UseGuards(BearerTokenGuard)
export class ContentPageController {
  constructor(
    private readonly createPageUseCase: CreatePageUseCase,
    private readonly updatePageUseCase: UpdatePageUseCase,
    private readonly deletePageUseCase: DeletePageUseCase,
    private readonly getPageUseCase: GetPageUseCase,
    private readonly getPageByIdUseCase: GetPageByIdUseCase,
    private readonly listPagesUseCase: ListPagesUseCase,
  ) {}

  @Public()
  @Get("by-slug/:slug")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get a page by slug",
    description:
      "Retrieves a single published page by its slug. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Page retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Page not found",
  })
  async getPageBySlug(@Param() params: PageSlugParamsDto) {
    return this.getPageUseCase.execute({ slug: params.slug });
  }

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List published pages (public)",
    description:
      "Returns only published pages. Accessible without authentication.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Pages retrieved successfully",
  })
  async listPublishedPages(@Query() query: ListPagesQueryDto) {
    return this.listPagesUseCase.execute({
      ...query,
      status: ContentStatus.PUBLISHED,
    });
  }

  @Get("admin")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List all pages (admin only)",
    description:
      "Returns pages across all statuses, including drafts. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Pages retrieved successfully",
  })
  async listAllPages(@Query() query: ListPagesQueryDto) {
    return this.listPagesUseCase.execute(query);
  }

  @Get(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get a page by id (admin only)",
    description:
      "Retrieves a single CMS page by its id across all statuses, including drafts. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Page retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Page not found",
  })
  async getPageById(@Param() params: PageIdParamsDto) {
    return this.getPageByIdUseCase.execute({ id: params.id });
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Create a page (admin only)",
    description: "Creates a new CMS page. Restricted to admin roles.",
  })
  @ApiBody({ type: CreatePageDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Page created successfully",
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "A page with this slug already exists",
  })
  async createPage(@Body() dto: CreatePageDto) {
    return this.createPageUseCase.execute(dto);
  }

  @Patch(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Update a page (admin only)",
    description:
      "Updates an existing CMS page. Only provided fields are patched.",
  })
  @ApiBody({ type: UpdatePageDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Page updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Page not found",
  })
  async updatePage(
    @Param() params: PageIdParamsDto,
    @Body() dto: UpdatePageDto,
  ) {
    return this.updatePageUseCase.execute({ id: params.id, ...dto });
  }

  @Delete(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Delete a page (admin only)",
    description: "Soft-deletes a CMS page. Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Page deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Page not found",
  })
  async deletePage(@Param() params: PageIdParamsDto) {
    return this.deletePageUseCase.execute({ id: params.id });
  }
}
