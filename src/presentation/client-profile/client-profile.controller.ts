import { Controller, Patch, Body, Req, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Request } from "express";
import { ReviewClientVerificationUseCase } from "@/domain/client-profile/use-cases/review-client-verification.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { ReviewClientVerificationDto } from "./dto/client-profile.dto";

@ApiTags("Client Profiles")
@Controller("client-profiles")
export class ClientProfileController {
  constructor(
    private readonly reviewClientVerificationUseCase: ReviewClientVerificationUseCase,
  ) {}

  @Patch("verification")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Review client verification (admin only)",
    description: `
    **Verification Badge Flow**

    Sets a client profile's \`verification_status\` to \`verified\` or \`rejected\`.
    Verified clients display a verification badge on their public profile.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`403\`: Not an admin
    - \`404\`: Client profile not found
    - \`500\`: Internal server error
    `,
  })
  async reviewVerification(
    @Body() dto: ReviewClientVerificationDto,
    @Req() req: Request,
  ) {
    return this.reviewClientVerificationUseCase.execute(dto, req.user.userId);
  }
}
