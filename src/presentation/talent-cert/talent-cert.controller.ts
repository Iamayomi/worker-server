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
import { AddCertificationUseCase } from "@/domain/talent-cert/use-cases/add-certification.usecase";
import { ListCertificationsUseCase } from "@/domain/talent-cert/use-cases/list-certifications.usecase";
import { ListMyCertificationsUseCase } from "@/domain/talent-cert/use-cases/list-my-certifications.usecase";
import { UpdateCertificationUseCase } from "@/domain/talent-cert/use-cases/update-certification.usecase";
import { RemoveCertificationUseCase } from "@/domain/talent-cert/use-cases/remove-certification.usecase";
import { AdminAddCertificationUseCase } from "@/domain/talent-cert/use-cases/admin-add-certification.usecase";
import { AdminUpdateCertificationUseCase } from "@/domain/talent-cert/use-cases/admin-update-certification.usecase";
import { AdminRemoveCertificationUseCase } from "@/domain/talent-cert/use-cases/admin-remove-certification.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { Public, HttpUserId } from "@/common/decorators/auth.decorator";
import { UserRole } from "@/common";
import {
  AddCertificationDto,
  UpdateCertificationDto,
  CertificationIdParamsDto,
  AdminAddCertificationDto,
  AdminUpdateCertificationDto,
  AdminDeleteCertificationDto,
} from "./dto";

@ApiTags("Talent Certifications")
@Controller("talent-cert")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentCertController {
  constructor(
    private readonly addCertificationUseCase: AddCertificationUseCase,
    private readonly listCertificationsUseCase: ListCertificationsUseCase,
    private readonly listMyCertificationsUseCase: ListMyCertificationsUseCase,
    private readonly updateCertificationUseCase: UpdateCertificationUseCase,
    private readonly removeCertificationUseCase: RemoveCertificationUseCase,
    private readonly adminAddCertificationUseCase: AdminAddCertificationUseCase,
    private readonly adminUpdateCertificationUseCase: AdminUpdateCertificationUseCase,
    private readonly adminRemoveCertificationUseCase: AdminRemoveCertificationUseCase,
  ) {}

  @Post("admin")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Add certification to any talent (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Certification added successfully",
  })
  async adminAdd(@Body() dto: AdminAddCertificationDto) {
    return this.adminAddCertificationUseCase.execute(dto);
  }

  @Patch("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Certification ID" })
  @ApiOperation({
    summary: "Update any talent's certification (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certification updated successfully",
  })
  async adminUpdate(
    @Param() params: CertificationIdParamsDto,
    @Body() dto: AdminUpdateCertificationDto,
  ) {
    return this.adminUpdateCertificationUseCase.execute({
      ...dto,
      id: params.id,
    });
  }

  @Delete("admin/:id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Certification ID" })
  @ApiOperation({
    summary: "Remove any talent's certification (admin only)",
    description: "Restricted to admin roles.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certification removed successfully",
  })
  async adminRemove(
    @Param() params: CertificationIdParamsDto,
    @Body() dto: AdminDeleteCertificationDto,
  ) {
    return this.adminRemoveCertificationUseCase.execute({
      id: params.id,
      talentProfileId: dto.talentProfileId,
    });
  }

  @Public()
  @Get("talent/:talentProfileId")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "talentProfileId", description: "Talent profile ID" })
  @ApiOperation({
    summary: "List certifications for a talent profile (public)",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certifications retrieved successfully",
  })
  async listPublic(@Param("talentProfileId") talentProfileId: string) {
    return this.listCertificationsUseCase.execute(talentProfileId);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List my certifications",
    description: "Returns the authenticated talent's certifications.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certifications retrieved successfully",
  })
  async listMine(@HttpUserId() userId: string | undefined) {
    return this.listMyCertificationsUseCase.execute(userId || "");
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Add a certification" })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Certification added successfully",
  })
  async add(
    @Body() dto: AddCertificationDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.addCertificationUseCase.execute({
      ...dto,
      userId: userId || "",
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Certification ID" })
  @ApiOperation({ summary: "Update a certification" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certification updated successfully",
  })
  async update(
    @Param() params: CertificationIdParamsDto,
    @Body() dto: UpdateCertificationDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.updateCertificationUseCase.execute({
      ...dto,
      id: params.id,
      userId: userId || "",
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Certification ID" })
  @ApiOperation({ summary: "Remove a certification" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certification removed successfully",
  })
  async remove(
    @Param() params: CertificationIdParamsDto,
    @HttpUserId() userId: string | undefined,
  ) {
    return this.removeCertificationUseCase.execute({
      id: params.id,
      userId: userId || "",
    });
  }
}
