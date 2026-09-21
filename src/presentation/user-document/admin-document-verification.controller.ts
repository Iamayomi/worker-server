import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { ListAdminVerificationsUseCase } from "@/domain/user-document/use-cases/list-admin-verifications.usecase";
import { ReviewVerificationUseCase } from "@/domain/user-document/use-cases/review-verification.usecase";
import {
  ListAdminVerificationsQueryDto,
  ReviewVerificationDto,
} from "./dto/document-verification.dto";

@ApiTags("Admin Verification")
@Controller("admin/verifications")
@UseGuards(BearerTokenGuard, RolesGuard)
export class AdminDocumentVerificationController {
  constructor(
    private readonly listAdminVerificationsUseCase: ListAdminVerificationsUseCase,
    private readonly reviewVerificationUseCase: ReviewVerificationUseCase,
  ) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List verification queue with per-status counts" })
  list(@Query() query: ListAdminVerificationsQueryDto) {
    const page = parseInt(query.page || "1", 10) || 1;
    const limit = parseInt(query.limit || "20", 10) || 20;
    return this.listAdminVerificationsUseCase.execute({
      page,
      limit,
      status: query.status,
    });
  }

  @Post(":id/review")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      "Approve or reject a document verification. Rejecting revokes any active badge.",
  })
  review(
    @Req() req: Request,
    @Param("id") id: string,
    @Body() dto: ReviewVerificationDto,
  ) {
    return this.reviewVerificationUseCase.execute({
      reviewerId: req.user.userId,
      verificationId: id,
      decision: dto.decision,
      note: dto.note,
    });
  }
}
