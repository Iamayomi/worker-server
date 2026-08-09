import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { GoogleCalendarService } from "@/infrastructure/google-calendar/google-calendar.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  GoogleCalendarCallbackInput,
  GoogleCalendarCallbackResult,
} from "../interface/google-calendar.interface";

@Injectable()
export class CallbackGoogleCalendarUseCase {
  private readonly logger = new StructuredLogger(
    CallbackGoogleCalendarUseCase.name,
  );

  constructor(private readonly googleCalendarService: GoogleCalendarService) {}

  async execute(
    data: GoogleCalendarCallbackInput,
  ): Promise<IApiResponse<GoogleCalendarCallbackResult>> {
    try {
      const userId = this.googleCalendarService.verifyState(data.state);
      if (!userId) {
        return ResponseBuilder.error({
          message: "Invalid Google Calendar OAuth state",
          code: "INVALID_STATE",
          statusCode: 400,
        });
      }

      const tokens = await this.googleCalendarService.exchangeCode(data.code);
      await this.googleCalendarService.saveTokensForUser(userId, tokens);

      this.logger.info("Google Calendar connected", { userId });

      return ResponseBuilder.success(
        {
          success: true,
          userId,
          email: tokens.email,
        },
        "Google Calendar connected successfully",
      );
    } catch (error) {
      this.logger.error("Google Calendar callback failed", error);
      return ResponseBuilder.error(
        {
          success: false,
          reason: "Google Calendar authorization failed",
        },
        400,
      );
    }
  }
}
