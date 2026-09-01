import { Injectable } from "@nestjs/common";
import { GoogleGmailTokenRepository } from "@/infrastructure/database/google-gmail/google-gmail-token.repository";
import { GoogleGmailTokenData } from "@/domain/google-gmail/interface/google-gmail.interface";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class GetGoogleGmailStatusUseCase {
  constructor(private readonly tokenRepo: GoogleGmailTokenRepository) {}
  async execute(userId: string): Promise<IApiResponse<GoogleGmailTokenData>> {
    const entity = await this.tokenRepo.findByUserId(userId);
    if (!entity)
      return ResponseBuilder.success(
        {
          googleEmail: undefined,
          accessTokenEnc: undefined,
          refreshTokenEnc: undefined,
          expiresAt: undefined,
          scopes: undefined,
        },
        "Google Gmail not connected",
        200,
      );
    return ResponseBuilder.success(
      {
        googleEmail: entity.googleEmail,
        accessTokenEnc: entity.accessTokenEnc,
        refreshTokenEnc: entity.refreshTokenEnc,
        expiresAt: entity.expiresAt,
        scopes: entity.scopes,
      },
      "Google Gmail status retrieved successfully",
      200,
    );
  }
}
