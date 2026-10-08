import { Injectable } from "@nestjs/common";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { OutlookSendResult } from "../interface/outlook.interface";

export interface SendOutlookMessageDto {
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
export class SendOutlookMessageUseCase {
  constructor(
    private readonly outlookService: MicrosoftOutlookService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
    dto: SendOutlookMessageDto,
  ): Promise<IApiResponse<OutlookSendResult>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Outlook send",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const result = await this.outlookService.sendMessage({
        userId,
        to: dto.to,
        subject: dto.subject,
        body: dto.body,
        cc: dto.cc,
        bcc: dto.bcc,
        html: dto.html,
        threadId: dto.threadId,
        inReplyTo: dto.inReplyTo,
        references: dto.references,
      });

      return ResponseBuilder.success(result, "Outlook message sent");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Outlook is not connected"
          ? "Outlook is not connected"
          : "Failed to send Outlook message";
      return ResponseBuilder.error(
        {
          message,
          code: "OUTLOOK_ERROR",
          statusCode: 400,
        },
        400,
      );
    }
  }
}
