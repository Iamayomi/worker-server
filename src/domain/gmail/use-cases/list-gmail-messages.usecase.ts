import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google-gmail/google-gmail.service";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { PlanType } from "@/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GmailListMessagesData } from "../interface/gmail.interface";

export interface ListGmailMessagesDto {
  q?: string;
  maxResults?: number;
  pageToken?: string;
  labelIds?: string[];
}

@Injectable()
export class ListGmailMessagesUseCase {
  constructor(
    private readonly googleGmailService: GoogleGmailService,
    private readonly planGuardService: PlanGuardService,
  ) {}

  async execute(
    userId: string,
    query: ListGmailMessagesDto = {},
  ): Promise<IApiResponse<GmailListMessagesData>> {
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

      const result = await this.googleGmailService.listMessages({
        userId,
        query: query.q,
        maxResults: query.maxResults,
        pageToken: query.pageToken,
        labelIds: query.labelIds,
      });

      return ResponseBuilder.success(result, "Gmail messages retrieved");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Gmail is not connected"
          ? "Gmail is not connected"
          : "Failed to retrieve Gmail messages";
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
