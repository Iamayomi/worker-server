import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  GmailCallbackInput,
  GmailCallbackResult,
} from "../interface/gmail.interface";

@Injectable()
export class CallbackGoogleGmailUseCase {
  private readonly logger = new StructuredLogger(
    CallbackGoogleGmailUseCase.name,
  );

  constructor(private readonly googleGmailService: GoogleGmailService) {}

  async execute(
    data: GmailCallbackInput,
  ): Promise<IApiResponse<GmailCallbackResult>> {
    try {
      const userId = this.googleGmailService.verifyState(data.state);
      if (!userId) {
        return ResponseBuilder.error({
          message: "Invalid Gmail OAuth state",
          code: "INVALID_STATE",
          statusCode: 400,
        });
      }

      const tokens = await this.googleGmailService.exchangeCode(data.code);
      await this.googleGmailService.saveTokensForUser(userId, tokens);

      this.logger.info("Gmail connected", { userId });

      return ResponseBuilder.success(
        {
          success: true,
          userId,
          email: tokens.email,
        },
        "Gmail connected successfully",
      );
    } catch (error) {
      this.logger.error("Gmail callback failed", error);
      return ResponseBuilder.error(
        {
          success: false,
          reason: "Gmail authorization failed",
        },
        400,
      );
    }
  }
}
