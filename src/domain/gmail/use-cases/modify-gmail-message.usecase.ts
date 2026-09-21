import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GmailMessageDetailData } from "../interface/gmail.interface";

export interface ModifyGmailMessageDto {
  addLabelIds?: string[];
  removeLabelIds?: string[];
}

@Injectable()
export class ModifyGmailMessageUseCase {
  constructor(
    private readonly googleGmailService: GoogleGmailService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
    messageId: string,
    data: ModifyGmailMessageDto,
  ): Promise<IApiResponse<GmailMessageDetailData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Gmail inbox",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const message = await this.googleGmailService.modifyMessage({
        userId,
        messageId,
        addLabelIds: data.addLabelIds,
        removeLabelIds: data.removeLabelIds,
      });

      return ResponseBuilder.success(message, "Gmail message updated");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Gmail is not connected"
          ? "Gmail is not connected"
          : "Failed to update Gmail message";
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
