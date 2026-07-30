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
import { UploadResumeUseCase } from "@/domain/talent-resume/use-cases/upload-resume.usecase";
import { ListResumesUseCase } from "@/domain/talent-resume/use-cases/list-resumes.usecase";
import { DeleteResumeUseCase } from "@/domain/talent-resume/use-cases/delete-resume.usecase";
import { SetPrimaryResumeUseCase } from "@/domain/talent-resume/use-cases/set-primary-resume.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { CreateResumeDto } from "../dto/resume/resume.dto";

@ApiTags("Talent Resume")
@Controller("talent/resumes")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class TalentResumeController {
  constructor(
    private readonly uploadResumeUseCase: UploadResumeUseCase,
    private readonly listResumesUseCase: ListResumesUseCase,
    private readonly deleteResumeUseCase: DeleteResumeUseCase,
    private readonly setPrimaryResumeUseCase: SetPrimaryResumeUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List my resumes",
    description:
      "Returns all resume documents for the authenticated talent, ordered by creation date descending.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Resumes retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async list(@HttpUser() user: UserContext) {
    return this.listResumesUseCase.execute({ userId: user.userId });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Upload a resume",
    description:
      "Creates a resume document record for the authenticated talent. If no resume exists yet, it is automatically set as primary.",
  })
  @ApiBody({ type: CreateResumeDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Resume uploaded successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Talent profile not found",
  })
  async upload(@Body() dto: CreateResumeDto, @HttpUser() user: UserContext) {
    return this.uploadResumeUseCase.execute({
      ...dto,
      userId: user.userId,
    });
  }

  @Patch(":id/primary")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Set primary resume",
    description:
      "Marks a resume as the primary document. All other resumes for this talent are unmarked as primary.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Resume set as primary successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Resume not found",
  })
  async setPrimary(@Param("id") id: string, @HttpUser() user: UserContext) {
    return this.setPrimaryResumeUseCase.execute({
      id,
      userId: user.userId,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Delete a resume",
    description: "Deletes a resume document owned by the authenticated talent.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Resume deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Resume not found",
  })
  async delete(@Param("id") id: string, @HttpUser() user: UserContext) {
    return this.deleteResumeUseCase.execute({
      id,
      userId: user.userId,
    });
  }
}
