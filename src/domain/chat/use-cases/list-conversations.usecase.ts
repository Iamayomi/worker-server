import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ConversationSummaryData,
  IPagination,
} from "../interface/chat.interface";

@Injectable()
export class ListConversationsUseCase {
  private readonly logger = new StructuredLogger(ListConversationsUseCase.name);

  constructor(private readonly conversationRepo: ConversationRepository) {}

  async execute(data: {
    userId: string;
    page?: number;
    limit?: number;
  }): Promise<
    IApiResponse<{ items: ConversationSummaryData[]; pagination: IPagination }>
  > {
    try {
      const page = data.page ?? 1;
      const limit = data.limit ?? 20;
      const { items, total } = await this.conversationRepo.listForUser(
        data.userId,
        page,
        limit,
      );

      const totalPages = Math.ceil(total / limit);

      return ResponseBuilder.success({
        items: items.map(row => ({
          id: row.conversationId,
          jobId: row.jobId ?? undefined,
          jobTitle: row.jobTitle ?? undefined,
          participant: {
            userId: row.participantId,
            email: row.participantEmail,
            accountType: row.participantAccountType,
            name: row.participantName,
          },
          lastMessage: row.lastMessageAt
            ? {
                body: row.lastMessagePreview ?? undefined,
                createdAt: row.lastMessageAt.toISOString(),
              }
            : null,
          unreadCount: row.unreadCount,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      });
    } catch (error) {
      this.logger.error("List conversations failed", error);
      return ResponseBuilder.internalError("Failed to list conversations");
    }
  }
}
