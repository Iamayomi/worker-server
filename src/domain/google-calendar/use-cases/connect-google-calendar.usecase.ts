import { Injectable } from "@nestjs/common";
import { GoogleCalendarService } from "@/infrastructure/google/google-calendar.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType, FeatureType } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GoogleCalendarAuthUrlData } from "../interface/google-calendar.interface";

@Injectable()
export class ConnectGoogleCalendarUseCase {
  constructor(
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
  ): Promise<IApiResponse<GoogleCalendarAuthUrlData>> {
    try {
      const gateMessage = await this.planGuardService.requireFeature(
        userId,
        FeatureType.ALLOWS_GOOGLE_CALENDAR,
        "Google Calendar sync",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const authUrl = this.googleCalendarService.generateAuthUrl(userId);
      return ResponseBuilder.success(
        { authUrl },
        "Google Calendar authorization URL generated",
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to generate Google Calendar authorization URL",
      );
    }
  }
}
