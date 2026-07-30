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
import { AddWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/add-work-experience.usecase";
import { UpdateWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/update-work-experience.usecase";
import { RemoveWorkExperienceUseCase } from "@/domain/talent-experience/use-cases/remove-work-experience.usecase";
import { ListWorkExperiencesUseCase } from "@/domain/talent-experience/use-cases/list-work-experiences.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  CreateWorkExperienceDto,
  UpdateWorkExperienceDto,
} from "../dto/work-experience/work-experience.dto";

@ApiTags("Talent Work Experience")
@Controller("talent/experiences")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentExperienceController {
  constructor(
    private readonly addWorkExperienceUseCase: AddWorkExperienceUseCase,
    private readonly updateWorkExperienceUseCase: UpdateWorkExperienceUseCase,
    private readonly removeWorkExperienceUseCase: RemoveWorkExperienceUseCase,
    private readonly listWorkExperiencesUseCase: ListWorkExperiencesUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List work experiences",
    description:
      "Returns all work experience entries for the authenticated talent, ordered by start date descending.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experiences retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async list(@HttpUser() user: UserContext) {
    return this.listWorkExperiencesUseCase.execute({ userId: user.userId });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Add work experience",
    description:
      "Creates a new work experience entry for the authenticated talent profile.",
  })
  @ApiBody({ type: CreateWorkExperienceDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Work experience added successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async create(
    @Body() dto: CreateWorkExperienceDto,
    @HttpUser() user: UserContext,
  ) {
    return this.addWorkExperienceUseCase.execute({
      ...dto,
      userId: user.userId,
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update work experience",
    description:
      "Updates an existing work experience entry owned by the authenticated talent.",
  })
  @ApiBody({ type: UpdateWorkExperienceDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experience updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Work experience not found",
  })
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateWorkExperienceDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateWorkExperienceUseCase.execute({
      ...dto,
      id,
      userId: user.userId,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Remove work experience",
    description:
      "Deletes a work experience entry owned by the authenticated talent.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Work experience removed successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Work experience not found",
  })
  async remove(@Param("id") id: string, @HttpUser() user: UserContext) {
    return this.removeWorkExperienceUseCase.execute({
      id,
      userId: user.userId,
    });
  }
}
