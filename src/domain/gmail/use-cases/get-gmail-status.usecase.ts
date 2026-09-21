import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GmailStatusData } from "../interface/gmail.interface";

@Injectable()
export class GetGmailStatusUseCase {
  constructor(private readonly googleGmailService: GoogleGmailService) {}

  async execute(userId: string): Promise<IApiResponse<GmailStatusData>> {
    try {
      const status = await this.googleGmailService.getConnection(userId);
      return ResponseBuilder.success(status, "Gmail status retrieved");
    } catch {
      return ResponseBuilder.internalError("Failed to retrieve Gmail status");
    }
  }
}
