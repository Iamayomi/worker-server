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
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UserRole } from "@/common";
import { ListEmailTemplatesUseCase } from "@/domain/email-template/use-cases/list-email-templates.usecase";
import { GetEmailTemplateUseCase } from "@/domain/email-template/use-cases/get-email-template.usecase";
import { CreateEmailTemplateUseCase } from "@/domain/email-template/use-cases/create-email-template.usecase";
import { UpdateEmailTemplateUseCase } from "@/domain/email-template/use-cases/update-email-template.usecase";
import { DeleteEmailTemplateUseCase } from "@/domain/email-template/use-cases/delete-email-template.usecase";
import { PreviewEmailTemplateUseCase } from "@/domain/email-template/use-cases/preview-email-template.usecase";
import { SendTestEmailUseCase } from "@/domain/email-template/use-cases/send-test-email.usecase";
import {
  ListEmailTemplatesQueryDto,
  GetEmailTemplateParamsDto,
  CreateEmailTemplateBodyDto,
  UpdateEmailTemplateBodyDto,
  DeleteEmailTemplateParamsDto,
  PreviewEmailTemplateBodyDto,
  SendTestEmailBodyDto,
} from "./dto/email-template.dto";

@ApiTags("Email Templates")
@Controller("email-templates")
@UseGuards(BearerTokenGuard, RolesGuard)
@ApiBearerAuth()
export class EmailTemplateController {
  constructor(
    private readonly listEmailTemplatesUseCase: ListEmailTemplatesUseCase,
    private readonly getEmailTemplateUseCase: GetEmailTemplateUseCase,
    private readonly createEmailTemplateUseCase: CreateEmailTemplateUseCase,
    private readonly updateEmailTemplateUseCase: UpdateEmailTemplateUseCase,
    private readonly deleteEmailTemplateUseCase: DeleteEmailTemplateUseCase,
    private readonly previewEmailTemplateUseCase: PreviewEmailTemplateUseCase,
    private readonly sendTestEmailUseCase: SendTestEmailUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "List all email templates" })
  @ApiQuery({
    name: "category",
    required: false,
    enum: [
      "transactional",
      "marketing",
      "notification",
      "lifecycle",
      "business",
      "system",
    ],
  })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ["draft", "active", "archived"],
  })
  @ApiQuery({ name: "search", required: false })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Templates retrieved successfully",
  })
  async listTemplates(@Query() query: ListEmailTemplatesQueryDto) {
    return this.listEmailTemplatesUseCase.execute({
      category: query.category,
      status: query.status,
      search: query.search,
    });
  }

  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Get a single email template" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Template retrieved successfully",
  })
  async getTemplate(@Param() params: GetEmailTemplateParamsDto) {
    return this.getEmailTemplateUseCase.execute({ id: params.id });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Create a new email template" })
  @ApiBody({ type: CreateEmailTemplateBodyDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Template created successfully",
  })
  async createTemplate(
    @Body() dto: CreateEmailTemplateBodyDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createEmailTemplateUseCase.execute({
      ...dto,
      created_by: user.userId,
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Update an email template" })
  @ApiBody({ type: UpdateEmailTemplateBodyDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Template updated successfully",
  })
  async updateTemplate(
    @Param() params: GetEmailTemplateParamsDto,
    @Body() dto: UpdateEmailTemplateBodyDto,
  ) {
    return this.updateEmailTemplateUseCase.execute({
      id: params.id,
      ...dto,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Delete an email template" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Template deleted successfully",
  })
  async deleteTemplate(@Param() params: DeleteEmailTemplateParamsDto) {
    return this.deleteEmailTemplateUseCase.execute({ id: params.id });
  }

  @Post("preview")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Preview an email template with sample data" })
  @ApiBody({ type: PreviewEmailTemplateBodyDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Preview generated successfully",
  })
  async previewTemplate(@Body() dto: PreviewEmailTemplateBodyDto) {
    return this.previewEmailTemplateUseCase.execute({
      id: dto.id,
      variables: dto.variables,
    });
  }

  @Post("test-send")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Send a test email using a template" })
  @ApiBody({ type: SendTestEmailBodyDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Test email sent successfully",
  })
  async sendTestEmail(@Body() dto: SendTestEmailBodyDto) {
    return this.sendTestEmailUseCase.execute({
      id: dto.id,
      to: dto.to,
      variables: dto.variables,
    });
  }
}
