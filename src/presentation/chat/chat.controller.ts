import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { CreateConversationUseCase } from "@/domain/chat/use-cases/create-conversation.usecase";
import { ListConversationsUseCase } from "@/domain/chat/use-cases/list-conversations.usecase";
import { GetConversationUseCase } from "@/domain/chat/use-cases/get-conversation.usecase";
import { AcceptConversationUseCase } from "@/domain/chat/use-cases/accept-conversation.usecase";
import { DeclineConversationUseCase } from "@/domain/chat/use-cases/decline-conversation.usecase";
import { ListMessagesUseCase } from "@/domain/chat/use-cases/list-messages.usecase";
import { SendMessageUseCase } from "@/domain/chat/use-cases/send-message.usecase";
import { MarkConversationReadUseCase } from "@/domain/chat/use-cases/mark-conversation-read.usecase";
import { GetUnreadCountUseCase } from "@/domain/chat/use-cases/get-unread-count.usecase";
import { SearchPeopleUseCase } from "@/domain/chat/use-cases/search-people.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import {
  ConversationIdParamsDto,
  CreateConversationDto,
  ListConversationsQueryDto,
  ListMessagesQueryDto,
  SearchPeopleQueryDto,
  SendMessageDto,
} from "./dto/chat.dto";

@ApiTags("Chat")
@Controller("chat")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class ChatController {
  constructor(
    private readonly createConversationUseCase: CreateConversationUseCase,
    private readonly listConversationsUseCase: ListConversationsUseCase,
    private readonly getConversationUseCase: GetConversationUseCase,
    private readonly acceptConversationUseCase: AcceptConversationUseCase,
    private readonly declineConversationUseCase: DeclineConversationUseCase,
    private readonly listMessagesUseCase: ListMessagesUseCase,
    private readonly sendMessageUseCase: SendMessageUseCase,
    private readonly markConversationReadUseCase: MarkConversationReadUseCase,
    private readonly getUnreadCountUseCase: GetUnreadCountUseCase,
    private readonly searchPeopleUseCase: SearchPeopleUseCase,
  ) {}

  @Get("people/search")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Search people to message",
    description:
      "Returns people the caller is allowed to message: clients see talents, talents see clients, admins see talents. Matches by name, company or email.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Matching people",
  })
  async searchPeople(
    @Query() dto: SearchPeopleQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.searchPeopleUseCase.execute({
      userId: user.userId,
      query: dto.q,
    });
  }

  @Post("conversations")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Create a conversation",
    description:
      "Starts a direct conversation between the authenticated user and one other user, optionally scoped to a job. Reuses an existing conversation between the same parties.",
  })
  @ApiBody({ type: CreateConversationDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Conversation created",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Participant or job not found",
  })
  async create(
    @Body() dto: CreateConversationDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createConversationUseCase.execute({
      userId: user.userId,
      participantIds: dto.participantIds,
      participantEmails: dto.participantEmails,
      jobId: dto.jobId,
    });
  }

  @Get("conversations")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List my conversations",
    description:
      "Returns the authenticated user's conversations (newest activity first) with the other party, last message preview and unread count.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Conversations retrieved successfully",
  })
  async list(
    @Query() query: ListConversationsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.listConversationsUseCase.execute({
      userId: user.userId,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get("conversations/unread-count")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get unread message count",
    description:
      "Returns the total number of messages across the authenticated user's conversations that they have not yet read.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Unread count retrieved successfully",
  })
  async unreadCount(@HttpUser() user: UserContext) {
    return this.getUnreadCountUseCase.execute({ userId: user.userId });
  }

  @Get("conversations/:id/messages")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "List messages in a conversation",
    description:
      "Returns messages for a conversation (oldest first), paginated with a `beforeId` cursor for loading history.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Messages retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Not a participant of this conversation",
  })
  async listMessages(
    @Param() params: ConversationIdParamsDto,
    @Query() query: ListMessagesQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.listMessagesUseCase.execute({
      conversationId: params.id,
      userId: user.userId,
      beforeId: query.beforeId,
      limit: query.limit,
    });
  }

  @Post("conversations/:id/messages")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Send a message",
    description:
      "Persists a message in the conversation, updates the last-message preview, marks the sender's copy as read and pushes the message to connected participants in real time.",
  })
  @ApiBody({ type: SendMessageDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Message sent",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Not a participant of this conversation",
  })
  async sendMessage(
    @Param() params: ConversationIdParamsDto,
    @Body() dto: SendMessageDto,
    @HttpUser() user: UserContext,
  ) {
    return this.sendMessageUseCase.execute({
      conversationId: params.id,
      userId: user.userId,
      body: dto.body,
      attachmentUrl: dto.attachmentUrl,
      attachmentName: dto.attachmentName,
      attachmentSize: dto.attachmentSize,
      attachmentType: dto.attachmentType,
    });
  }

  @Patch("conversations/:id/read")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Mark conversation as read",
    description:
      "Sets the authenticated user's last-read timestamp to now, clearing the unread count for this conversation.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Conversation marked as read",
  })
  async markRead(
    @Param() params: ConversationIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.markConversationReadUseCase.execute({
      conversationId: params.id,
      userId: user.userId,
    });
  }

  @Post("conversations/:id/accept")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Accept a conversation request",
    description:
      "Allows the recipient of a pending conversation request to accept it, unlocking messaging.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Conversation request accepted",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Request is not pending",
  })
  async accept(
    @Param() params: ConversationIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.acceptConversationUseCase.execute({
      conversationId: params.id,
      userId: user.userId,
    });
  }

  @Post("conversations/:id/decline")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Decline a conversation request",
    description:
      "Allows the recipient of a pending conversation request to decline it, keeping messaging locked.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Conversation request declined",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Request is not pending",
  })
  async decline(
    @Param() params: ConversationIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.declineConversationUseCase.execute({
      conversationId: params.id,
      userId: user.userId,
    });
  }

  @Get("conversations/:id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get conversation",
    description:
      "Returns a single conversation with its participants and optional job context. Only accessible to participants.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Conversation retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Conversation not found",
  })
  async getConversation(
    @Param() params: ConversationIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.getConversationUseCase.execute({
      id: params.id,
      userId: user.userId,
    });
  }
}
