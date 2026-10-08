import { Injectable } from "@nestjs/common";
import { GoogleGmailService } from "@/infrastructure/google/google-gmail.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType, FeatureType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GmailAuthUrlData } from "../interface/gmail.interface";

@Injectable()
export class ConnectGoogleGmailUseCase {
  constructor(
    private readonly googleGmailService: GoogleGmailService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(userId: string): Promise<IApiResponse<GmailAuthUrlData>> {
    try {
      const gateMessage = await this.planGuardService.requireFeature(
        userId,
        FeatureType.ALLOWS_GMAIL_INBOX,
        "Gmail inbox",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const authUrl = this.googleGmailService.generateAuthUrl(userId);
      return ResponseBuilder.success(
        { authUrl },
        "Gmail authorization URL generated",
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to generate Gmail authorization URL",
      );
    }
  }
}
