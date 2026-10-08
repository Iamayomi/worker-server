import { Injectable } from "@nestjs/common";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { OutlookListMessagesResult } from "../interface/outlook.interface";

export interface ListOutlookMessagesDto {
  query?: string;
  maxResults?: number;
  pageToken?: string;
  folderId?: string;
}

@Injectable()
export class ListOutlookMessagesUseCase {
  constructor(
    private readonly outlookService: MicrosoftOutlookService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
    query: ListOutlookMessagesDto = {},
  ): Promise<IApiResponse<OutlookListMessagesResult>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Outlook inbox",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const result = await this.outlookService.listMessages({
        userId,
        query: query.query,
        maxResults: query.maxResults,
        pageToken: query.pageToken,
        folderId: query.folderId,
      });

      return ResponseBuilder.success(result, "Outlook messages retrieved");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Outlook is not connected"
          ? "Outlook is not connected"
          : "Failed to retrieve Outlook messages";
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
