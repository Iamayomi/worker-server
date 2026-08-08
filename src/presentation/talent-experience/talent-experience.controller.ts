import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { AddWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/add-work-experience.usecase";
import { ListWorkExperiencesUseCase } from "@/domain/talent-experience/use-cases/list-work-experiences.usecase";
import { ListMyWorkExperiencesUseCase } from "@/domain/talent-experience/use-cases/list-my-work-experiences.usecase";
import { UpdateWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/update-work-experience.usecase";
import { RemoveWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/remove-work-experience.usecase";
import { AdminAddWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/admin-add-work-experience.usecase";
import { AdminUpdateWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/admin-update-work-experience.usecase";
import { AdminRemoveWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/admin-remove-work-experience.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { Public, HttpUserId } from "@/common/decorators/auth.decorator";
import { UserRole } from "@/common";
import {
  AddWorkExperienceDto,
  UpdateWorkExperienceDto,
  WorkExperienceIdParamsDto,
  AdminAddWorkExperienceDto,
  AdminUpdateWorkExperienceDto,
  AdminDeleteWorkExperienceDto,
} from "./dto";

@ApiTags("Talent Work Experience")
@Controller("talent-experience")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentExperienceController {
  constructor(
    private readonly addWorkExperienceUseCase: AddWorkExperienceUseCase,
    private readonly listWorkExperiencesUseCase: ListWorkExperiencesUseCase,
    private readonly listMyWorkExperiencesUseCase: ListMyWorkExperiencesUseCase,
    private readonly updateWorkExperienceUseCase: UpdateWorkExperienceUseCase,
    private readonly removeWorkExperienceUseCase: RemoveWorkExperienceUseCase,
    private readonly adminAddWorkExperienceUseCase: AdminAddWorkExperienceUseCase,
    private readonly adminUpdateWorkExperienceUseCase: AdminUpdateWorkExperienceUseCase,
    private readonly adminRemoveWorkExperienceUseCase: AdminRemoveWorkExperienceUseCase,
  ) {}

  @Post("admin")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Add work experience to any talent (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Work experience added successfully",
  })
  async adminAdd(@Body() dto: AdminAddWorkExperienceDto) {
    return this.adminAddWorkExperienceUseCase.execute(dto);
  }

  @Patch("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Work experience ID" })
  @ApiOperation({
    summary: "Update any talent's work experience (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experience updated successfully",
  })
  async adminUpdate(
    @Param() params: WorkExperienceIdParamsDto,
    @Body() dto: AdminUpdateWorkExperienceDto,
  ) {
    return this.adminUpdateWorkExperienceUseCase.execute({
      ...dto,
      id: params.id,
    });
  }

  @Delete("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Work experience ID" })
  @ApiOperation({
    summary: "Remove any talent's work experience (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experience removed successfully",
  })
  async adminRemove(
    @Param() params: WorkExperienceIdParamsDto,
    @Body() dto: AdminDeleteWorkExperienceDto,
  ) {
    return this.adminRemoveWorkExperienceUseCase.execute({
      id: params.id,
      talentProfileId: dto.talentProfileId,
    });
  }

  @Public()
  @Get("talent/:talentProfileId")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "talentProfileId", description: "Talent profile ID" })
  @ApiOperation({
    summary: "List work experiences for a talent profile (public)",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experiences retrieved successfully",
  })
  async listPublic(
    @Param("talentProfileId") talentProfileId: string,
  ) {
    return this.listWorkExperiencesUseCase.execute(talentProfileId);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List my work experiences",
    description: "Returns the authenticated talent's work history (newest first).",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experiences retrieved successfully",
  })
  async listMine(@HttpUserId() userId: string | undefined) {
    return this.listMyWorkExperiencesUseCase.execute(userId || "");
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Add a work experience entry" })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Work experience added successfully",
  })
  async add(
    @Body() dto: AddWorkExperienceDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.addWorkExperienceUseCase.execute({
      ...dto,
      userId: userId || "",
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Work experience ID" })
  @ApiOperation({ summary: "Update a work experience entry" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experience updated successfully",
  })
  async update(
    @Param() params: WorkExperienceIdParamsDto,
    @Body() dto: UpdateWorkExperienceDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.updateWorkExperienceUseCase.execute({
      ...dto,
      id: params.id,
      userId: userId || "",
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Work experience ID" })
  @ApiOperation({ summary: "Remove a work experience entry" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experience removed successfully",
  })
  async remove(
    @Param() params: WorkExperienceIdParamsDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.removeWorkExperienceUseCase.execute({
      id: params.id,
      userId: userId || "",
    });
  }
}
