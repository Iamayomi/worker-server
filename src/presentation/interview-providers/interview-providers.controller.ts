import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Request, Response } from "express";
import { ConfigService } from "@nestjs/config";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public } from "@/common/decorators/auth.decorator";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType, VideoProvider } from "@/common";
import {
  createPaymentRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { MicrosoftCalendarService } from "@/infrastructure/microsoft/microsoft-calendar.service";

const allowedProviders = new Set<VideoProvider>([
  VideoProvider.MICROSOFT_TEAMS,
  VideoProvider.ZOOM,
]);

@ApiTags("Interview providers")
@Controller("interview-providers")
export class InterviewProvidersController {
  private readonly frontendUrl: string;

  constructor(
    private readonly providerService: MicrosoftCalendarService,
    private readonly planGuard: PlanGuardUseCase,
    config: ConfigService,
  ) {
    this.frontendUrl =
      config.get<string>("app.frontend_url") || "http://localhost:3001";
  }

  private provider(value: string): VideoProvider {
    if (!allowedProviders.has(value as VideoProvider))
      throw new Error("Unsupported interview provider");
    return value as VideoProvider;
  }

  private async checkPlan(userId: string) {
    return this.planGuard.requirePlan(
      userId,
      PlanType.PRO,
      "Interview video integrations",
    );
  }

  @Get(":provider/status")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get interview provider connection status" })
  async status(@Param("provider") provider: string, @Req() req: Request) {
    const kind = this.provider(provider);
    const message = await this.checkPlan(req.user.userId);
    if (message)
      return ResponseBuilder.error(createPaymentRequiredError(message));
    return ResponseBuilder.success(
      await this.providerService.status(req.user.userId, kind),
    );
  }

  @Get(":provider/auth-url")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get interview provider OAuth URL" })
  async authUrl(@Param("provider") provider: string, @Req() req: Request) {
    const kind = this.provider(provider);
    const message = await this.checkPlan(req.user.userId);
    if (message)
      return ResponseBuilder.error(createPaymentRequiredError(message));
    try {
      return ResponseBuilder.success({
        authUrl: this.providerService.generateAuthUrl(kind, req.user.userId),
      });
    } catch (error) {
      return ResponseBuilder.error(
        error instanceof Error
          ? error.message
          : "Provider OAuth is not configured",
      );
    }
  }

  @Get(":provider/callback")
  @Public()
  @ApiOperation({ summary: "Interview provider OAuth callback" })
  async callback(
    @Param("provider") provider: string,
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
  ) {
    try {
      await this.providerService.callback(this.provider(provider), code, state);
      return res.redirect(`${this.frontendUrl}/settings?${provider}=connected`);
    } catch {
      return res.redirect(`${this.frontendUrl}/settings?${provider}=error`);
    }
  }

  @Post(":provider/disconnect")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Disconnect interview provider" })
  async disconnect(@Param("provider") provider: string, @Req() req: Request) {
    const kind = this.provider(provider);
    await this.providerService.disconnect(req.user.userId, kind);
    return ResponseBuilder.success(
      { connected: false },
      `${provider} disconnected`,
    );
  }
}
