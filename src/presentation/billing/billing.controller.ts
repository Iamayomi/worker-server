import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ConfigService } from "@nestjs/config";
import { Public, HttpUserId } from "@/common/decorators/auth.decorator";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { GetSubscriptionUseCase } from "@/domain/billing/use-cases/get-subscription.usecase";
import { InitCheckoutUseCase } from "@/domain/billing/use-cases/init-checkout.usecase";
import { CancelSubscriptionUseCase } from "@/domain/billing/use-cases/cancel-subscription.usecase";
import { HandleSubscriptionWebhookUseCase } from "@/domain/billing/use-cases/handle-subscription-webhook.usecase";
import { ListInvoicesUseCase } from "@/domain/billing/use-cases/list-invoices.usecase";
import { InitCheckoutDto, WebhookEventDto } from "./dto";

@ApiTags("Billing")
@Controller("billing")
export class BillingController {
  constructor(
    private readonly getSubscriptionUseCase: GetSubscriptionUseCase,
    private readonly initCheckoutUseCase: InitCheckoutUseCase,
    private readonly cancelSubscriptionUseCase: CancelSubscriptionUseCase,
    private readonly handleSubscriptionWebhookUseCase: HandleSubscriptionWebhookUseCase,
    private readonly listInvoicesUseCase: ListInvoicesUseCase,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get current subscription" })
  async getSubscription(@HttpUserId() userId: string | undefined) {
    return this.getSubscriptionUseCase.execute(userId || "");
  }

  @Post("checkout")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(200)
  @ApiOperation({ summary: "Initialize a checkout for a plan" })
  async initCheckout(
    @HttpUserId() userId: string | undefined,
    @Body() body: InitCheckoutDto,
  ) {
    return this.initCheckoutUseCase.execute({
      userId: userId || "",
      plan: body.plan,
      currency: body.currency,
    });
  }

  @Post("cancel")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(200)
  @ApiOperation({ summary: "Cancel the current subscription" })
  async cancelSubscription(@HttpUserId() userId: string | undefined) {
    return this.cancelSubscriptionUseCase.execute(userId || "");
  }

  @Get("invoices")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List subscription invoices" })
  async listInvoices(
    @HttpUserId() userId: string | undefined,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.listInvoicesUseCase.execute(userId || "", {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post("webhook")
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: "Flutterwave webhook receiver" })
  async webhook(
    @Body() body: WebhookEventDto,
    @Headers("verif-hash") verifHash: string | undefined,
  ) {
    const expected = this.configService.get<string>("flutterwave.secret_hash", {
      infer: true,
    });

    if (expected && verifHash && verifHash !== expected) {
      return { status: "error", message: "Invalid webhook hash" };
    }

    return this.handleSubscriptionWebhookUseCase.execute(body);
  }
}
