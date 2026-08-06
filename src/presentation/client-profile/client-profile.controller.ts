import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from "@nestjs/swagger";
import { Request } from "express";
import { ReviewClientVerificationUseCase } from "@/domain/client-profile/use-cases/review-client-verification.usecase";
import { GetClientProfileUseCase } from "@/domain/client-profile/use-cases/get-client-profile.usecase";
import { UpdateClientProfileUseCase } from "@/domain/client-profile/use-cases/update-client-profile.usecase";
import { GetClientProfileByIdUseCase } from "@/domain/client-profile/use-cases/get-client-profile-by-id.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { Public } from "@/common/decorators/auth.decorator";
import { UserRole } from "@/common";
import {
  ReviewClientVerificationDto,
  UpdateClientProfileDto,
} from "./dto/client-profile.dto";

@ApiTags("Client Profiles")
@Controller("client-profiles")
export class ClientProfileController {
  constructor(
    private readonly reviewClientVerificationUseCase: ReviewClientVerificationUseCase,
    private readonly getClientProfileUseCase: GetClientProfileUseCase,
    private readonly updateClientProfileUseCase: UpdateClientProfileUseCase,
    private readonly getClientProfileByIdUseCase: GetClientProfileByIdUseCase,
  ) {}

  @Get("me")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get my client profile",
    description:
      "Returns the authenticated client's own profile, including their profile ID and company name.",
  })
  async getMyProfile(@Req() req: Request) {
    return this.getClientProfileUseCase.execute(req.user.userId);
  }

  @Patch("me")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update my client profile",
    description:
      "Updates editable fields on the authenticated client's profile.",
  })
  async updateMyProfile(
    @Body() dto: UpdateClientProfileDto,
    @Req() req: Request,
  ) {
    return this.updateClientProfileUseCase.execute(dto, req.user.userId);
  }

  @Public()
  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", description: "Client profile ID" })
  @ApiOperation({
    summary: "Get client profile by ID",
    description:
      "Returns a public client profile by profile ID, e.g. when a talent views a job posted by the company.",
  })
  async getProfileById(@Param("id") id: string) {
    return this.getClientProfileByIdUseCase.execute(id);
  }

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
