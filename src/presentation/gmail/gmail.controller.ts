import {
  Controller,
  Get,
  Post,
  Query,
  Param,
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
  ApiParam,
} from "@nestjs/swagger";
import { Response } from "express";
import { ConfigService } from "@nestjs/config";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public, HttpUserId } from "@/common/decorators/auth.decorator";
import { GetGmailStatusUseCase } from "@/domain/gmail/use-cases/get-gmail-status.usecase";
import { ConnectGoogleGmailUseCase } from "@/domain/gmail/use-cases/connect-google-gmail.usecase";
import { CallbackGoogleGmailUseCase } from "@/domain/gmail/use-cases/callback-google-gmail.usecase";
import { DisconnectGoogleGmailUseCase } from "@/domain/gmail/use-cases/disconnect-google-gmail.usecase";
import { ListGmailMessagesUseCase } from "@/domain/gmail/use-cases/list-gmail-messages.usecase";
import { GetGmailMessageUseCase } from "@/domain/gmail/use-cases/get-gmail-message.usecase";
import { ListGmailLabelsUseCase } from "@/domain/gmail/use-cases/list-gmail-labels.usecase";

@ApiTags("Gmail")
@Controller("google-gmail")
export class GmailController {
  private readonly frontendUrl: string;

  constructor(
    private readonly getStatusUseCase: GetGmailStatusUseCase,
    private readonly connectUseCase: ConnectGoogleGmailUseCase,
    private readonly callbackUseCase: CallbackGoogleGmailUseCase,
    private readonly disconnectUseCase: DisconnectGoogleGmailUseCase,
    private readonly listMessagesUseCase: ListGmailMessagesUseCase,
    private readonly getMessageUseCase: GetGmailMessageUseCase,
    private readonly listLabelsUseCase: ListGmailLabelsUseCase,
    private readonly configService: ConfigService,
  ) {
    this.frontendUrl =
      this.configService.get<string>("app.frontend_url") ||
      "http://localhost:3001";
  }

  @Get("status")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get Gmail connection status" })
  async status(@HttpUserId() userId: string) {
    return this.getStatusUseCase.execute(userId);
  }

  @Get("auth-url")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get Gmail OAuth authorization URL" })
  async authUrl(@HttpUserId() userId: string) {
    return this.connectUseCase.execute(userId);
  }

  @Get("callback")
  @Public()
  @ApiQuery({ name: "code", required: true })
  @ApiQuery({ name: "state", required: true })
  @ApiOperation({ summary: "Gmail OAuth callback (redirect)" })
  async callback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
  ) {
    if (!code || !state) {
      return res.redirect(`${this.frontendUrl}/settings?gmail=error`);
    }
    const result = await this.callbackUseCase.execute({ code, state });
    if (!result.success) {
      return res.redirect(`${this.frontendUrl}/settings?gmail=error`);
    }
    return res.redirect(`${this.frontendUrl}/settings?gmail=connected`);
  }

  @Post("disconnect")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Disconnect Gmail" })
  async disconnect(@HttpUserId() userId: string) {
    return this.disconnectUseCase.execute(userId);
  }

  @Get("messages")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List Gmail messages" })
  @ApiQuery({ name: "q", required: false, description: "Gmail search query" })
  @ApiQuery({
    name: "query",
    required: false,
    description: "Alias for q (web client sends query)",
  })
  @ApiQuery({
    name: "maxResults",
    required: false,
    description: "Max results (default 20)",
  })
  @ApiQuery({ name: "pageToken", required: false })
  @ApiQuery({ name: "labelIds", required: false, isArray: true })
  async listMessages(
    @HttpUserId() userId: string,
    @Query("q") q: string,
    @Query("query") queryAlias: string,
    @Query("maxResults") maxResults: string,
    @Query("pageToken") pageToken: string,
    @Query("labelIds") labelIds: string[],
  ) {
    return this.listMessagesUseCase.execute(userId, {
      q: q ?? queryAlias,
      maxResults: maxResults ? Number(maxResults) : undefined,
      pageToken,
      labelIds,
    });
  }

  @Get("messages/:id")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiParam({ name: "id", required: true })
  @ApiOperation({ summary: "Get a single Gmail message" })
  async getMessage(@HttpUserId() userId: string, @Param("id") id: string) {
    return this.getMessageUseCase.execute(userId, id);
  }

  @Get("labels")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List Gmail labels" })
  async listLabels(@HttpUserId() userId: string) {
    return this.listLabelsUseCase.execute(userId);
  }
}
