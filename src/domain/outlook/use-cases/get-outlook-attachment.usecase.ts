import { Injectable } from "@nestjs/common";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface OutlookAttachmentData {
  filename: string;
  mimeType: string;
  size: number;
  data: string;
}

@Injectable()
export class GetOutlookAttachmentUseCase {
  constructor(
    private readonly outlookService: MicrosoftOutlookService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<IApiResponse<OutlookAttachmentData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Outlook attachment",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const result = await this.outlookService.getAttachment(
        userId,
        messageId,
        attachmentId,
      );

      return ResponseBuilder.success(result, "Outlook attachment retrieved");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Outlook is not connected"
          ? "Outlook is not connected"
          : "Failed to retrieve Outlook attachment";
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
