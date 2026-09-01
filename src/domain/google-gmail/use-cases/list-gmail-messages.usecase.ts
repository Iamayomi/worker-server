import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class ListGmailMessagesUseCase {
  constructor(private readonly gmailService: GoogleGmailService) {}
  async execute(
    userId: string,
    query: string,
    maxResults = 10,
  ): Promise<IApiResponse<{ messages: any[] }>> {
    try {
      const messages = await this.gmailService.listMessages(
        userId,
        query,
        maxResults,
      );
      return ResponseBuilder.success(
        { messages },
        "Gmail messages retrieved successfully",
        200,
      );
    } catch {
      return ResponseBuilder.internalError("Failed to retrieve Gmail messages");
    }
  }
}
