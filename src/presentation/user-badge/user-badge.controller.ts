import {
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
import { Public } from "@/common/decorators/auth.decorator";
import { PurchaseBadgeUseCase } from "@/domain/user-badge/use-cases/purchase-badge.usecase";
import { VerifyBadgeCheckoutUseCase } from "@/domain/user-badge/use-cases/verify-badge-checkout.usecase";
import { GetPublicBadgeUseCase } from "@/domain/user-badge/use-cases/get-public-badge.usecase";
import { VerifyBadgeQueryDto } from "./dto/user-badge.dto";

@ApiTags("Badge")
@Controller("verification")
export class UserBadgeController {
  constructor(
    private readonly purchaseBadgeUseCase: PurchaseBadgeUseCase,
    private readonly verifyBadgeCheckoutUseCase: VerifyBadgeCheckoutUseCase,
    private readonly getPublicBadgeUseCase: GetPublicBadgeUseCase,
  ) {}

  @Post("badge/checkout")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      "Initialize a one-time Flutterwave checkout for the Verified badge (verified documents required)",
  })
  checkout(@Req() req: Request) {
    return this.purchaseBadgeUseCase.execute(req.user.userId);
  }

  @Get("badge/verify")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Verify a badge checkout tx_ref after the Flutterwave redirect",
  })
  verifyCheckout(@Req() req: Request, @Query() query: VerifyBadgeQueryDto) {
    return this.verifyBadgeCheckoutUseCase.execute(
      req.user.userId,
      query.tx_ref,
    );
  }

  @Get("public/:userId")
  @Public()
  @ApiOperation({
    summary: "Public read of an active Verified badge for profile pages",
  })
  publicBadge(@Param("userId") userId: string) {
    return this.getPublicBadgeUseCase.execute(userId);
  }
}
