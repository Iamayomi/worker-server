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
import { AddEducationUseCase } from "@/domain/talent-edu/use-cases/add-education.usecase";
import { UpdateEducationUseCase } from "@/domain/talent-edu/use-cases/update-education.usecase";
import { RemoveEducationUseCase } from "@/domain/talent-edu/use-cases/remove-education.usecase";
import { ListEducationUseCase } from "@/domain/talent-edu/use-cases/list-education.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  CreateEducationDto,
  UpdateEducationDto,
} from "../dto/education/education.dto";

@ApiTags("Talent Education")
@Controller("talent/education")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentEduController {
  constructor(
    private readonly addEducationUseCase: AddEducationUseCase,
    private readonly updateEducationUseCase: UpdateEducationUseCase,
    private readonly removeEducationUseCase: RemoveEducationUseCase,
    private readonly listEducationUseCase: ListEducationUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List education entries",
    description:
      "Returns all education entries for the authenticated talent, ordered by start date descending.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education list retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async list(@HttpUser() user: UserContext) {
    return this.listEducationUseCase.execute({ userId: user.userId });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Add education entry",
    description:
      "Creates a new education entry for the authenticated talent profile.",
  })
  @ApiBody({ type: CreateEducationDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Education added successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async create(
    @Body() dto: CreateEducationDto,
    @HttpUser() user: UserContext,
  ) {
    return this.addEducationUseCase.execute({
      ...dto,
      userId: user.userId,
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update education entry",
    description:
      "Updates an existing education entry owned by the authenticated talent.",
  })
  @ApiBody({ type: UpdateEducationDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Education not found",
  })
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateEducationDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateEducationUseCase.execute({
      ...dto,
      id,
      userId: user.userId,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Remove education entry",
    description:
      "Deletes an education entry owned by the authenticated talent.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Education removed successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Education not found",
  })
  async remove(@Param("id") id: string, @HttpUser() user: UserContext) {
    return this.removeEducationUseCase.execute({
      id,
      userId: user.userId,
    });
  }
}
