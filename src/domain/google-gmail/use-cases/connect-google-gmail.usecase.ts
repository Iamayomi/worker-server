import { Injectable } from "@nestjs/common";
import { GoogleGmailTokenRepository } from "@/infrastructure/database/google-gmail/google-gmail-token.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class ConnectGoogleGmailUseCase {
  constructor(private readonly tokenRepo: GoogleGmailTokenRepository) {}
  async execute(userId: string): Promise<IApiResponse<{ authUrl: string }>> {
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}&redirect_uri=${process.env.GOOGLE_CALLBACK_URL || "http://localhost:3000/api/v1/auth/google/callback"}&response_type=code&scope=${encodeURIComponent("https://www.googleapis.com/auth/gmail.readonly")}&state=placeholder`;
    return ResponseBuilder.success(
      { authUrl },
      "Google Gmail authorization URL generated",
      200,
    );
  }
}
