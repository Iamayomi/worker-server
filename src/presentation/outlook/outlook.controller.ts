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
  Param,
  Body,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from "@nestjs/swagger";
import { Request, Response } from "express";
import { ConfigService } from "@nestjs/config";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public } from "@/common/decorators/auth.decorator";
import { GetOutlookStatusUseCase } from "@/domain/outlook/use-cases/get-outlook-status.usecase";
import { ConnectOutlookUseCase } from "@/domain/outlook/use-cases/connect-outlook.usecase";
import { CallbackOutlookUseCase } from "@/domain/outlook/use-cases/callback-outlook.usecase";
import { DisconnectOutlookUseCase } from "@/domain/outlook/use-cases/disconnect-outlook.usecase";
import { ListOutlookMessagesUseCase } from "@/domain/outlook/use-cases/list-outlook-messages.usecase";
import { GetOutlookMessageUseCase } from "@/domain/outlook/use-cases/get-outlook-message.usecase";
import { GetOutlookThreadUseCase } from "@/domain/outlook/use-cases/get-outlook-thread.usecase";
import { ListOutlookFoldersUseCase } from "@/domain/outlook/use-cases/list-outlook-folders.usecase";
import { SendOutlookMessageUseCase } from "@/domain/outlook/use-cases/send-outlook-message.usecase";
import { GetOutlookAttachmentUseCase } from "@/domain/outlook/use-cases/get-outlook-attachment.usecase";
import {
  ListOutlookMessagesDto,
  SendOutlookMessageDto,
} from "./dto/outlook.dto";

@ApiTags("Outlook")
@Controller("outlook")
export class OutlookController {
  private readonly frontendUrl: string;

  constructor(
    private readonly getStatusUseCase: GetOutlookStatusUseCase,
    private readonly connectUseCase: ConnectOutlookUseCase,
    private readonly callbackUseCase: CallbackOutlookUseCase,
    private readonly disconnectUseCase: DisconnectOutlookUseCase,
    private readonly listMessagesUseCase: ListOutlookMessagesUseCase,
    private readonly getMessageUseCase: GetOutlookMessageUseCase,
    private readonly getThreadUseCase: GetOutlookThreadUseCase,
    private readonly listFoldersUseCase: ListOutlookFoldersUseCase,
    private readonly sendMessageUseCase: SendOutlookMessageUseCase,
    private readonly getAttachmentUseCase: GetOutlookAttachmentUseCase,
    private readonly configService: ConfigService,
  ) {
    this.frontendUrl =
      this.configService.get<string>("app.frontend_url") ||
      "http://localhost:3001";
  }

  @Get("status")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get Outlook connection status" })
  async status(@Req() req: Request) {
    return this.getStatusUseCase.execute(req.user.userId);
  }

  @Get("auth-url")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get Outlook OAuth authorization URL" })
  async authUrl(@Req() req: Request) {
    return this.connectUseCase.execute(req.user.userId);
  }

  @Get("callback")
  @Public()
  @ApiQuery({ name: "code", required: true })
  @ApiQuery({ name: "state", required: true })
  @ApiOperation({ summary: "Outlook OAuth callback (redirect)" })
  async callback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Res() res: Response,
  ) {
    if (!code || !state) {
      return res.redirect(`${this.frontendUrl}/settings?outlook=error`);
    }
    const result = await this.callbackUseCase.execute({ code, state });
    if (!result.success) {
      return res.redirect(`${this.frontendUrl}/settings?outlook=error`);
    }
    return res.redirect(`${this.frontendUrl}/settings?outlook=connected`);
  }

  @Post("disconnect")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Disconnect Outlook" })
  async disconnect(@Req() req: Request) {
    return this.disconnectUseCase.execute(req.user.userId);
  }

  @Get("messages")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List Outlook messages" })
  async listMessages(
    @Req() req: Request,
    @Query() dto: ListOutlookMessagesDto,
  ) {
    return this.listMessagesUseCase.execute(req.user.userId, {
      query: dto.query,
      maxResults: dto.maxResults,
      pageToken: dto.pageToken,
      folderId: dto.folderId,
    });
  }

  @Get("messages/:id")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiParam({ name: "id", required: true })
  @ApiOperation({ summary: "Get a single Outlook message" })
  async getMessage(@Req() req: Request, @Param("id") id: string) {
    return this.getMessageUseCase.execute(req.user.userId, id);
  }

  @Get("folders")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List Outlook folders" })
  async listFolders(@Req() req: Request) {
    return this.listFoldersUseCase.execute(req.user.userId);
  }

  @Get("threads/:id")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiParam({ name: "id", required: true })
  @ApiOperation({ summary: "Get an Outlook thread with all its messages" })
  async getThread(@Req() req: Request, @Param("id") id: string) {
    return this.getThreadUseCase.execute(req.user.userId, id);
  }

  @Post("messages/send")
  @HttpCode(HttpStatus.OK)
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Send an Outlook message or reply" })
  async sendMessage(@Req() req: Request, @Body() dto: SendOutlookMessageDto) {
    return this.sendMessageUseCase.execute(req.user.userId, dto);
  }

  @Get("messages/:id/attachments/:attachmentId")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiParam({ name: "id", required: true })
  @ApiParam({ name: "attachmentId", required: true })
  @ApiOperation({ summary: "Download an Outlook attachment" })
  async getAttachment(
    @Req() req: Request,
    @Param("id") id: string,
    @Param("attachmentId") attachmentId: string,
  ) {
    return this.getAttachmentUseCase.execute(req.user.userId, id, attachmentId);
  }
}
