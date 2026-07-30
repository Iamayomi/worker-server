import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from "@nestjs/swagger";
import { GetAllUsersUseCase } from "@/domain/user/use-cases/get-all-users.usecase";
import { SuspendUserUseCase } from "@/domain/user/use-cases/suspend-user.usecase";
import { ActivateUserUseCase } from "@/domain/user/use-cases/activate-user.usecase";
import { GetAdminDashboardUseCase } from "@/domain/user/use-cases/get-admin-dashboard.usecase";
import { QueryAuditUseCase } from "@/domain/audit/use-cases/query-audit.usecase";
import {
  AdminListAllResumesUseCase,
  AdminDeleteResumeUseCase,
  AdminUploadResumeUseCase,
} from "@/domain/talent-resume";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import {
  GetUsersQueryDto,
  SuspendUserDto,
  UserIdParamsDto,
  GetAuditsDto,
  AdminCreateResumeDto,
} from "./dto/admin.dto";

@ApiTags("Admin")
@Controller("admin")
@UseGuards(BearerTokenGuard, RolesGuard)
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN)
export class AdminController {
  constructor(
    private readonly getAllUsersUseCase: GetAllUsersUseCase,
    private readonly suspendUserUseCase: SuspendUserUseCase,
    private readonly activateUserUseCase: ActivateUserUseCase,
    private readonly getAdminDashboardUseCase: GetAdminDashboardUseCase,
    private readonly queryAuditUseCase: QueryAuditUseCase,
    private readonly adminListAllResumesUseCase: AdminListAllResumesUseCase,
    private readonly adminDeleteResumeUseCase: AdminDeleteResumeUseCase,
    private readonly adminUploadResumeUseCase: AdminUploadResumeUseCase,
  ) {}

  @Get("dashboard")
  @ApiOperation({
    summary: "Get admin dashboard stats",
    description:
      "Returns aggregated statistics for the admin dashboard. Only accessible by SUPER_ADMIN.",
  })
  async getDashboard() {
    return this.getAdminDashboardUseCase.execute();
  }

  @Get("users")
  @ApiOperation({
    summary: "Get all users (admin)",
    description:
      "Returns a paginated list of all users. Supports filtering by role, status, and search query. Only accessible by SUPER_ADMIN.",
  })
  async getUsers(@Query() query: GetUsersQueryDto) {
    return this.getAllUsersUseCase.execute(query);
  }

  @Patch("users/:id/suspend")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Suspend a user",
    description:
      "Suspends a user account by ID. The user will be unable to authenticate until reactivated. Only accessible by SUPER_ADMIN.",
  })
  async suspendUser(
    @Param() id: UserIdParamsDto,
    @Body() data: SuspendUserDto,
  ) {
    return this.suspendUserUseCase.execute({ userId: id.id, ...data });
  }

  @Patch("users/:id/activate")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Activate a suspended user",
    description:
      "Reactivates a previously suspended user account. Only accessible by SUPER_ADMIN.",
  })
  async activateUser(@Param() id: UserIdParamsDto) {
    return this.activateUserUseCase.execute({ userId: id.id });
  }

  @Get("audits")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Query audit logs",
    description:
      "Queries paginated audit log entries with optional filters. Only accessible by SUPER_ADMIN.",
  })
  async getAudits(@Query() query: GetAuditsDto) {
    return this.queryAuditUseCase.execute(query);
  }

  /** RESUMES */

  @Get("resumes")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List all resumes",
    description:
      "Returns all resume documents across all talents. Only accessible by SUPER_ADMIN.",
  })
  async listAllResumes() {
    return this.adminListAllResumesUseCase.execute();
  }

  @Post("resumes")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Upload resume for a talent",
    description:
      "Creates a resume document record on behalf of a talent. Only accessible by SUPER_ADMIN.",
  })
  @ApiBody({ type: AdminCreateResumeDto })
  async uploadResume(@Body() dto: AdminCreateResumeDto) {
    return this.adminUploadResumeUseCase.execute({
      userId: dto.userId,
      name: dto.name,
      fileUrl: dto.fileUrl,
      fileType: dto.fileType,
      isPrimary: dto.isPrimary,
    });
  }

  @Delete("resumes/:id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Delete any resume",
    description:
      "Deletes a resume document by ID, regardless of ownership. Only accessible by SUPER_ADMIN.",
  })
  async deleteResume(@Param() params: UserIdParamsDto) {
    return this.adminDeleteResumeUseCase.execute({ id: params.id });
  }
}
