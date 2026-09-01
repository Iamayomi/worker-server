import { Injectable } from "@nestjs/common";
import { GoogleGmailTokenRepository } from "@/infrastructure/database/google-gmail/google-gmail-token.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class DisconnectGoogleGmailUseCase {
  constructor(private readonly tokenRepo: GoogleGmailTokenRepository) {}
  async execute(userId: string): Promise<IApiResponse<{ success: boolean }>> {
    await this.tokenRepo.deleteByUserId(userId);
    return ResponseBuilder.success(
      { success: true },
      "Google Gmail disconnected successfully",
      200,
    );
  }
}
