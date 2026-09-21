import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GmailAttachmentData } from "../interface/gmail.interface";

@Injectable()
export class GetGmailAttachmentUseCase {
  constructor(
    private readonly googleGmailService: GoogleGmailService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<IApiResponse<GmailAttachmentData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Gmail inbox",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const attachment = await this.googleGmailService.getAttachment(
        userId,
        messageId,
        attachmentId,
      );

      return ResponseBuilder.success(attachment, "Gmail attachment retrieved");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Gmail is not connected"
          ? "Gmail is not connected"
          : "Failed to retrieve Gmail attachment";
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
