import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { PlanType } from "@/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GmailMessageDetailData } from "../interface/gmail.interface";

@Injectable()
export class GetGmailMessageUseCase {
  constructor(
    private readonly googleGmailService: GoogleGmailService,
    private readonly planGuardService: PlanGuardService,
  ) {}

  async execute(
    userId: string,
    messageId: string,
  ): Promise<IApiResponse<GmailMessageDetailData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Gmail inbox",
      );
      if (gateMessage) {
        return ResponseBuilder.error({
          message: gateMessage,
          code: "PLAN_REQUIRED",
          statusCode: 402,
        });
      }

      const message = await this.googleGmailService.getMessage(
        userId,
        messageId,
      );
      return ResponseBuilder.success(message, "Gmail message retrieved");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Gmail is not connected"
          ? "Gmail is not connected"
          : "Failed to retrieve Gmail message";
      return ResponseBuilder.error(
        {
          message,
          code: "GMAIL_ERROR",
          statusCode: 400,
        },
        400,
      );
    }
  }
}
