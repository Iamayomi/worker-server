import {
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { Request, Response } from "express";
import { ConfigService } from "@nestjs/config";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public } from "@/common/decorators/auth.decorator";
import { GetGoogleCalendarStatusUseCase } from "@/domain/google-calendar/use-cases/get-google-calendar-status.usecase";
import { ConnectGoogleCalendarUseCase } from "@/domain/google-calendar/use-cases/connect-google-calendar.usecase";
import { CallbackGoogleCalendarUseCase } from "@/domain/google-calendar/use-cases/callback-google-calendar.usecase";
import { DisconnectGoogleCalendarUseCase } from "@/domain/google-calendar/use-cases/disconnect-google-calendar.usecase";

@ApiTags("Google Calendar")
@Controller("google-calendar")
export class GoogleCalendarController {
  private readonly frontendUrl: string;

  constructor(
    private readonly getStatusUseCase: GetGoogleCalendarStatusUseCase,
    private readonly connectUseCase: ConnectGoogleCalendarUseCase,
    private readonly callbackUseCase: CallbackGoogleCalendarUseCase,
    private readonly disconnectUseCase: DisconnectGoogleCalendarUseCase,
    private readonly configService: ConfigService,
  ) {
    this.frontendUrl =
      this.configService.get<string>("app.frontend_url") ||
      "http://localhost:3001";
  }

  @Get("status")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get Google Calendar connection status" })
  async status(@Req() req: Request) {
    return this.getStatusUseCase.execute(req.user.userId);
  }

  @Get("auth-url")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get Google Calendar OAuth authorization URL" })
  async authUrl(@Req() req: Request) {
    return this.connectUseCase.execute(req.user.userId);
  }

  @Get("callback")
  @Public()
  @ApiQuery({ name: "code", required: true })
  @ApiQuery({ name: "state", required: true })
  @ApiOperation({ summary: "Google Calendar OAuth callback (redirect)" })
  async callback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
  ) {
    if (!code || !state) {
      return res.redirect(`${this.frontendUrl}/settings?google=error`);
    }
    const result = await this.callbackUseCase.execute({ code, state });
    if (!result.success) {
      return res.redirect(`${this.frontendUrl}/settings?google=error`);
    }
    return res.redirect(`${this.frontendUrl}/settings?google=connected`);
  }

  @Post("disconnect")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Disconnect Google Calendar" })
  async disconnect(@Req() req: Request) {
    return this.disconnectUseCase.execute(req.user.userId);
  }
}
