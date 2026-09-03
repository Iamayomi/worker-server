import { Injectable } from "@nestjs/common";
import { GoogleCalendarService } from "@/infrastructure/google-calendar/google-calendar.service";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { PlanType } from "@/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GoogleCalendarAuthUrlData } from "../interface/google-calendar.interface";

@Injectable()
export class ConnectGoogleCalendarUseCase {
  constructor(
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly planGuardService: PlanGuardService,
  ) {}

  async execute(
    userId: string,
  ): Promise<IApiResponse<GoogleCalendarAuthUrlData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.PRO,
        "Google Calendar sync",
      );
      if (gateMessage) {
        return ResponseBuilder.error({
          message: gateMessage,
          code: "PLAN_REQUIRED",
          statusCode: 402,
        });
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
