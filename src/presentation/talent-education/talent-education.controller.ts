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
import { AddEducationUseCase } from "@/domain/talent-education/use-cases/add-education.usecase";
import { ListEducationsUseCase } from "@/domain/talent-education/use-cases/list-educations.usecase";
import { ListMyEducationsUseCase } from "@/domain/talent-education/use-cases/list-my-educations.usecase";
import { UpdateEducationUseCase } from "@/domain/talent-education/use-cases/update-education.usecase";
import { RemoveEducationUseCase } from "@/domain/talent-education/use-cases/remove-education.usecase";
import { AdminAddEducationUseCase } from "@/domain/talent-education/use-cases/admin-add-education.usecase";
import { AdminUpdateEducationUseCase } from "@/domain/talent-education/use-cases/admin-update-education.usecase";
import { AdminRemoveEducationUseCase } from "@/domain/talent-education/use-cases/admin-remove-education.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { Public, HttpUserId } from "@/common/decorators/auth.decorator";
import { UserRole } from "@/common";
import {
  AddEducationDto,
  UpdateEducationDto,
  EducationIdParamsDto,
  AdminAddEducationDto,
  AdminUpdateEducationDto,
  AdminDeleteEducationDto,
} from "./dto";

@ApiTags("Talent Education")
@Controller("talent-education")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentEducationController {
  constructor(
    private readonly addEducationUseCase: AddEducationUseCase,
    private readonly listEducationsUseCase: ListEducationsUseCase,
    private readonly listMyEducationsUseCase: ListMyEducationsUseCase,
    private readonly updateEducationUseCase: UpdateEducationUseCase,
    private readonly removeEducationUseCase: RemoveEducationUseCase,
    private readonly adminAddEducationUseCase: AdminAddEducationUseCase,
    private readonly adminUpdateEducationUseCase: AdminUpdateEducationUseCase,
    private readonly adminRemoveEducationUseCase: AdminRemoveEducationUseCase,
  ) {}

  @Post("admin")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Add education to any talent (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Education added successfully",
  })
  async adminAdd(@Body() dto: AdminAddEducationDto) {
    return this.adminAddEducationUseCase.execute(dto);
  }

  @Patch("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Education ID" })
  @ApiOperation({
    summary: "Update any talent's education (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education updated successfully",
  })
  async adminUpdate(
    @Param() params: EducationIdParamsDto,
    @Body() dto: AdminUpdateEducationDto,
  ) {
    return this.adminUpdateEducationUseCase.execute({
      ...dto,
      id: params.id,
    });
  }

  @Delete("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Education ID" })
  @ApiOperation({
    summary: "Remove any talent's education (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education removed successfully",
  })
  async adminRemove(
    @Param() params: EducationIdParamsDto,
    @Body() dto: AdminDeleteEducationDto,
  ) {
    return this.adminRemoveEducationUseCase.execute({
      id: params.id,
      talentProfileId: dto.talentProfileId,
    });
  }

  @Public()
  @Get("talent/:talentProfileId")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "talentProfileId", description: "Talent profile ID" })
  @ApiOperation({
    summary: "List education entries for a talent profile (public)",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education retrieved successfully",
  })
  async listPublic(@Param("talentProfileId") talentProfileId: string) {
    return this.listEducationsUseCase.execute(talentProfileId);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List my education entries",
    description: "Returns the authenticated talent's education history.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education retrieved successfully",
  })
  async listMine(@HttpUserId() userId: string | undefined) {
    return this.listMyEducationsUseCase.execute(userId || "");
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Add an education entry" })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Education added successfully",
  })
  async add(
    @Body() dto: AddEducationDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.addEducationUseCase.execute({
      ...dto,
      userId: userId || "",
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Education ID" })
  @ApiOperation({ summary: "Update an education entry" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education updated successfully",
  })
  async update(
    @Param() params: EducationIdParamsDto,
    @Body() dto: UpdateEducationDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.updateEducationUseCase.execute({
      ...dto,
      id: params.id,
      userId: userId || "",
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Education ID" })
  @ApiOperation({ summary: "Remove an education entry" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education removed successfully",
  })
  async remove(
    @Param() params: EducationIdParamsDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.removeEducationUseCase.execute({
      id: params.id,
      userId: userId || "",
    });
  }
}
