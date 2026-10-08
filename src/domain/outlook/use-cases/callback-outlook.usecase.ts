import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  OutlookCallbackInput,
  OutlookCallbackResult,
} from "../interface/outlook.interface";

@Injectable()
export class CallbackOutlookUseCase {
  private readonly logger = new StructuredLogger(CallbackOutlookUseCase.name);

  constructor(private readonly outlookService: MicrosoftOutlookService) {}

  async execute(
    data: OutlookCallbackInput,
  ): Promise<IApiResponse<OutlookCallbackResult>> {
    try {
      const userId = this.outlookService.verifyState(data.state);
      if (!userId) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid Outlook OAuth state"),
        );
      }

      const tokens = await this.outlookService.exchangeCode(data.code);
      await this.outlookService.saveTokensForUser(userId, tokens);

      this.logger.info("Outlook connected", { userId });

      return ResponseBuilder.success(
        {
          success: true,
          userId,
          email: tokens.email,
        },
        "Outlook connected successfully",
      );
    } catch (error) {
      this.logger.error("Outlook callback failed", error);
      return ResponseBuilder.error(
        {
          success: false,
          reason: "Outlook authorization failed",
        },
        400,
      );
    }
  }
}
