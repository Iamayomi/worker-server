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
import { GetMicrosoftCalendarStatusUseCase } from "@/domain/microsoft-calendar/use-cases/get-microsoft-calendar-status.usecase";
import { ConnectMicrosoftCalendarUseCase } from "@/domain/microsoft-calendar/use-cases/connect-microsoft-calendar.usecase";
import { CallbackMicrosoftCalendarUseCase } from "@/domain/microsoft-calendar/use-cases/callback-microsoft-calendar.usecase";
import { DisconnectMicrosoftCalendarUseCase } from "@/domain/microsoft-calendar/use-cases/disconnect-microsoft-calendar.usecase";

@ApiTags("Microsoft Calendar")
@Controller("microsoft-calendar")
export class MicrosoftCalendarController {
  private readonly frontendUrl: string;

  constructor(
    private readonly getStatusUseCase: GetMicrosoftCalendarStatusUseCase,
    private readonly connectUseCase: ConnectMicrosoftCalendarUseCase,
    private readonly callbackUseCase: CallbackMicrosoftCalendarUseCase,
    private readonly disconnectUseCase: DisconnectMicrosoftCalendarUseCase,
    private readonly configService: ConfigService,
  ) {
    this.frontendUrl =
      this.configService.get<string>("app.frontend_url") ||
      "http://localhost:3001";
  }

  @Get("status")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get Microsoft Calendar connection status" })
  async status(@Req() req: Request) {
    return this.getStatusUseCase.execute(req.user.userId);
  }

  @Get("auth-url")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get Microsoft Calendar OAuth authorization URL" })
  async authUrl(@Req() req: Request) {
    return this.connectUseCase.execute(req.user.userId);
  }

  @Get("callback")
  @Public()
  @ApiQuery({ name: "code", required: true })
  @ApiQuery({ name: "state", required: true })
  @ApiOperation({ summary: "Microsoft Calendar OAuth callback (redirect)" })
  async callback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
  ) {
    if (!code || !state) {
      return res.redirect(`${this.frontendUrl}/settings?microsoft=error`);
    }
    const result = await this.callbackUseCase.execute({ code, state });
    if (!result.success) {
      return res.redirect(`${this.frontendUrl}/settings?microsoft=error`);
    }
    return res.redirect(`${this.frontendUrl}/settings?microsoft=connected`);
  }

  @Post("disconnect")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Disconnect Microsoft Calendar" })
  async disconnect(@Req() req: Request) {
    return this.disconnectUseCase.execute(req.user.userId);
  }
}
