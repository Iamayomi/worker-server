import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class DisconnectGoogleGmailUseCase {
  constructor(private readonly googleGmailService: GoogleGmailService) {}

  async execute(userId: string): Promise<IApiResponse<{ connected: boolean }>> {
    try {
      await this.googleGmailService.disconnect(userId);
      return ResponseBuilder.success(
        { connected: false },
        "Gmail disconnected",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to disconnect Gmail");
    }
  }
}
