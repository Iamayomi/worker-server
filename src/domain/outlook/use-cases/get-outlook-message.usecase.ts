import { Injectable } from "@nestjs/common";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { OutlookMessageData } from "../interface/outlook.interface";

@Injectable()
export class GetOutlookMessageUseCase {
  constructor(
    private readonly outlookService: MicrosoftOutlookService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
    messageId: string,
  ): Promise<IApiResponse<OutlookMessageData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Outlook message",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const result = await this.outlookService.getMessage(userId, messageId);

      return ResponseBuilder.success(result, "Outlook message retrieved");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Outlook is not connected"
          ? "Outlook is not connected"
          : "Failed to retrieve Outlook message";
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
