import { Injectable } from "@nestjs/common";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { OutlookFolderData } from "../interface/outlook.interface";

@Injectable()
export class ListOutlookFoldersUseCase {
  constructor(
    private readonly outlookService: MicrosoftOutlookService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(userId: string): Promise<IApiResponse<OutlookFolderData[]>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Outlook folders",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const result = await this.outlookService.listFolders(userId);

      return ResponseBuilder.success(result, "Outlook folders retrieved");
    } catch (error) {
      const message =
        error instanceof Error && error.message === "Outlook is not connected"
          ? "Outlook is not connected"
          : "Failed to retrieve Outlook folders";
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
