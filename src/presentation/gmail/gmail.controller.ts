import {
  Body,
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
import { GetGmailThreadUseCase } from "@/domain/gmail/use-cases/get-gmail-thread.usecase";
import { SendGmailMessageUseCase } from "@/domain/gmail/use-cases/send-gmail-message.usecase";
import { ModifyGmailMessageUseCase } from "@/domain/gmail/use-cases/modify-gmail-message.usecase";
import { GetGmailAttachmentUseCase } from "@/domain/gmail/use-cases/get-gmail-attachment.usecase";
import {
  ListGmailMessagesQueryDto,
  ModifyGmailMessageDto,
  SendGmailMessageDto,
} from "./dto/gmail.dto";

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
    private readonly getThreadUseCase: GetGmailThreadUseCase,
    private readonly sendMessageUseCase: SendGmailMessageUseCase,
    private readonly modifyMessageUseCase: ModifyGmailMessageUseCase,
    private readonly getAttachmentUseCase: GetGmailAttachmentUseCase,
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
  async listMessages(
    @HttpUserId() userId: string,
    @Query() dto: ListGmailMessagesQueryDto,
  ) {
    return this.listMessagesUseCase.execute(userId, {
      q: dto.q ?? dto.query,
      maxResults: dto.maxResults,
      pageToken: dto.pageToken,
      labelIds: dto.labelIds,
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

  @Get("threads/:id")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiParam({ name: "id", required: true })
  @ApiOperation({ summary: "Get a Gmail thread with all its messages" })
  async getThread(@HttpUserId() userId: string, @Param("id") id: string) {
    return this.getThreadUseCase.execute(userId, id);
  }

  @Post("messages/send")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Send a Gmail message or reply" })
  async sendMessage(
    @HttpUserId() userId: string,
    @Body() dto: SendGmailMessageDto,
  ) {
    return this.sendMessageUseCase.execute(userId, dto);
  }

  @Post("messages/:id/modify")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiParam({ name: "id", required: true })
  @ApiOperation({
    summary: "Modify a Gmail message labels (archive, star, read, trash)",
  })
  async modifyMessage(
    @HttpUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: ModifyGmailMessageDto,
  ) {
    return this.modifyMessageUseCase.execute(userId, id, dto);
  }

  @Get("messages/:id/attachments/:attachmentId")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiParam({ name: "id", required: true })
  @ApiParam({ name: "attachmentId", required: true })
  @ApiOperation({ summary: "Download a Gmail attachment" })
  async getAttachment(
    @HttpUserId() userId: string,
    @Param("id") id: string,
    @Param("attachmentId") attachmentId: string,
  ) {
    return this.getAttachmentUseCase.execute(userId, id, attachmentId);
  }
}
