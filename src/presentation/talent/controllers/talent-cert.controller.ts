import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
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
import { AddCertificationUseCase } from "@/domain/talent-cert/use-cases/add-certification.usecase";
import { UpdateCertificationUseCase } from "@/domain/talent-cert/use-cases/update-certification.usecase";
import { RemoveCertificationUseCase } from "@/domain/talent-cert/use-cases/remove-certification.usecase";
import { ListCertificationsUseCase } from "@/domain/talent-cert/use-cases/list-certifications.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  CreateCertificationDto,
  UpdateCertificationDto,
} from "../dto/certification/certification.dto";

@ApiTags("Talent Certification")
@Controller("talent/certifications")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentCertController {
  constructor(
    private readonly addCertificationUseCase: AddCertificationUseCase,
    private readonly updateCertificationUseCase: UpdateCertificationUseCase,
    private readonly removeCertificationUseCase: RemoveCertificationUseCase,
    private readonly listCertificationsUseCase: ListCertificationsUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List certifications",
    description:
      "Returns all certification entries for the authenticated talent, ordered by issue date descending.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certifications retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async list(@HttpUser() user: UserContext) {
    return this.listCertificationsUseCase.execute({ userId: user.userId });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Add certification",
    description:
      "Creates a new certification entry for the authenticated talent profile.",
  })
  @ApiBody({ type: CreateCertificationDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Certification added successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async create(
    @Body() dto: CreateCertificationDto,
    @HttpUser() user: UserContext,
  ) {
    return this.addCertificationUseCase.execute({
      ...dto,
      userId: user.userId,
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update certification",
    description:
      "Updates an existing certification entry owned by the authenticated talent.",
  })
  @ApiBody({ type: UpdateCertificationDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certification updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Certification not found",
  })
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateCertificationDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateCertificationUseCase.execute({
      ...dto,
      id,
      userId: user.userId,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Remove certification",
    description:
      "Deletes a certification entry owned by the authenticated talent.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Certification removed successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Certification not found",
  })
  async remove(@Param("id") id: string, @HttpUser() user: UserContext) {
    return this.removeCertificationUseCase.execute({
      id,
      userId: user.userId,
    });
  }
}
