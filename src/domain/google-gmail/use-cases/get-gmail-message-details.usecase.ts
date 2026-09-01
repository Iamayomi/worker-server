import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class GetGmailMessageDetailsUseCase {
  constructor(private readonly gmailService: GoogleGmailService) {}
  async execute(userId: string, messageId: string): Promise<IApiResponse<any>> {
    try {
      const message = await this.gmailService.getMessageDetails(
        userId,
        messageId,
      );
      return ResponseBuilder.success(
        { message },
        "Gmail message details retrieved successfully",
        200,
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to retrieve Gmail message details",
      );
    }
  }
}
