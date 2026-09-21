import {
  Controller,
  Get,
  Post,
  Query,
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
  ApiHeader,
} from "@nestjs/swagger";
import { Request } from "express";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { ClientOnlyGuard } from "@/infrastructure/auth/guards/client-only.guard";
import { Public } from "@/common/decorators/auth.decorator";
import { GetSubscriptionUseCase } from "@/domain/subscription/use-cases/get-subscription.usecase";
import { CancelSubscriptionUseCase } from "@/domain/subscription/use-cases/cancel-subscription.usecase";
import { ResumeSubscriptionUseCase } from "@/domain/subscription/use-cases/resume-subscription.usecase";
import { GetSubscriptionUsageUseCase } from "@/domain/subscription/use-cases/get-subscription-usage.usecase";
import { ListPlansUseCase } from "@/domain/subscription/use-cases/list-plans.usecase";
import { InitCheckoutUseCase } from "@/domain/billing/use-cases/init-checkout.usecase";
import { ListInvoicesUseCase } from "@/domain/billing/use-cases/list-invoices.usecase";
import { HandleWebhookUseCase } from "@/domain/billing/use-cases/handle-webhook.usecase";
import { VerifyCheckoutUseCase } from "@/domain/billing/use-cases/verify-checkout.usecase";
import {
  InitCheckoutDto,
  ListInvoicesQueryDto,
  VerifyCheckoutQueryDto,
} from "./dto/billing.dto";

@ApiTags("Billing")
@Controller("billing")
export class BillingController {
  constructor(
    private readonly getSubscriptionUseCase: GetSubscriptionUseCase,
    private readonly initCheckoutUseCase: InitCheckoutUseCase,
    private readonly cancelSubscriptionUseCase: CancelSubscriptionUseCase,
    private readonly listInvoicesUseCase: ListInvoicesUseCase,
    private readonly handleWebhookUseCase: HandleWebhookUseCase,
    private readonly getSubscriptionUsageUseCase: GetSubscriptionUsageUseCase,
    private readonly listPlansUseCase: ListPlansUseCase,
    private readonly verifyCheckoutUseCase: VerifyCheckoutUseCase,
    private readonly resumeSubscriptionUseCase: ResumeSubscriptionUseCase,
  ) {}

  @Get("plans")
  @Public()
  @ApiOperation({ summary: "List available plans with limits and prices" })
  listPlans() {
    return this.listPlansUseCase.execute();
  }

  @Get()
  @UseGuards(BearerTokenGuard, ClientOnlyGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get current user subscription + plan limits" })
  getSubscription(@Req() req: Request) {
    return this.getSubscriptionUseCase.execute(req.user.userId);
  }

  @Post("checkout")
  @UseGuards(BearerTokenGuard, ClientOnlyGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Initialize a Flutterwave plan checkout" })
  initCheckout(@Req() req: Request, @Body() dto: InitCheckoutDto) {
    return this.initCheckoutUseCase.execute({
      userId: req.user.userId,
      plan: dto.plan,
      interval: dto.interval,
    });
  }

  @Get("verify")
  @UseGuards(BearerTokenGuard, ClientOnlyGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Verify a checkout tx_ref after Flutterwave redirect",
  })
  verifyCheckout(@Req() req: Request, @Query() query: VerifyCheckoutQueryDto) {
    return this.verifyCheckoutUseCase.execute(req.user.userId, query.tx_ref);
  }

  @Post("cancel")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard, ClientOnlyGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Cancel subscription at end of period" })
  cancel(@Req() req: Request) {
    return this.cancelSubscriptionUseCase.execute(req.user.userId);
  }

  @Post("resume")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard, ClientOnlyGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Resume a subscription pending cancellation" })
  resume(@Req() req: Request) {
    return this.resumeSubscriptionUseCase.execute(req.user.userId);
  }

  @Get("invoices")
  @UseGuards(BearerTokenGuard, ClientOnlyGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List user subscription invoices" })
  listInvoices(@Req() req: Request, @Query() query: ListInvoicesQueryDto) {
    const page = parseInt(query.page || "1", 10) || 1;
    const limit = parseInt(query.limit || "20", 10) || 20;
    return this.listInvoicesUseCase.execute(req.user.userId, page, limit);
  }

  @Get("usage")
  @UseGuards(BearerTokenGuard, ClientOnlyGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get current usage against plan quotas" })
  getUsage(@Req() req: Request) {
    return this.getSubscriptionUsageUseCase.execute(req.user.userId);
  }

  @Post("webhook")
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiHeader({ name: "verify-hash", required: false })
  @ApiOperation({ summary: "Flutterwave payment webhook" })
  async webhook(@Req() req: Request, @Body() body: Record<string, unknown>) {
    const signature = String(
      req.headers["verify-hash"] ?? req.headers["verif-hash"] ?? "",
    );
    const result = await this.handleWebhookUseCase.execute({
      payload: body,
      signature,
    });
    return { status: result.accepted ? "success" : "ignored" };
  }
}
