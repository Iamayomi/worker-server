import { Injectable } from "@nestjs/common";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType, FeatureType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { OutlookAuthUrlData } from "../interface/outlook.interface";

@Injectable()
export class ConnectOutlookUseCase {
  constructor(
    private readonly outlookService: MicrosoftOutlookService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(userId: string): Promise<IApiResponse<OutlookAuthUrlData>> {
    try {
      const gateMessage = await this.planGuardService.requireFeature(
        userId,
        FeatureType.ALLOWS_OUTLOOK,
        "Outlook sync",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const authUrl = this.outlookService.generateAuthUrl(userId);
      return ResponseBuilder.success(
        { authUrl },
        "Outlook authorization URL generated",
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to generate Outlook authorization URL",
      );
    }
  }
}
