import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GmailSendData } from "../interface/gmail.interface";

export interface SendGmailMessageDto {
  to: string;
  subject: string;
  body: string;
  cc?: string;
  bcc?: string;
  html?: boolean;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
}

@Injectable()
export class SendGmailMessageUseCase {
  constructor(
    private readonly googleGmailService: GoogleGmailService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
    data: SendGmailMessageDto,
  ): Promise<IApiResponse<GmailSendData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Gmail inbox",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const result = await this.googleGmailService.sendMessage({
        userId,
        to: data.to,
        subject: data.subject,
        body: data.body,
        cc: data.cc,
        bcc: data.bcc,
        html: data.html,
        threadId: data.threadId,
        inReplyTo: data.inReplyTo,
        references: data.references,
      });

      return ResponseBuilder.success(result, "Gmail message sent");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Gmail is not connected"
          ? "Gmail is not connected"
          : "Failed to send Gmail message";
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
