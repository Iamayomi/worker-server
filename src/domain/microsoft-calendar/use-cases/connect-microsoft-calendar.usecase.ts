import { Injectable } from "@nestjs/common";
import { MicrosoftCalendarService } from "@/infrastructure/microsoft/microsoft-calendar.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType, FeatureType, VideoProvider } from "@/common";
import {
  ResponseBuilder,
  createPaymentRequiredError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { MicrosoftCalendarAuthUrlData } from "../interface/microsoft-calendar.interface";

@Injectable()
export class ConnectMicrosoftCalendarUseCase {
  constructor(
    private readonly microsoftCalendarService: MicrosoftCalendarService,
    private readonly planGuardService: PlanGuardUseCase,
  ) {}

  async execute(
    userId: string,
  ): Promise<IApiResponse<MicrosoftCalendarAuthUrlData>> {
    try {
      const gateMessage = await this.planGuardService.requireFeature(
        userId,
        FeatureType.ALLOWS_MICROSOFT_TEAMS,
        "Microsoft Calendar sync",
      );
      if (gateMessage) {
        return ResponseBuilder.error(createPaymentRequiredError(gateMessage));
      }

      const authUrl = this.microsoftCalendarService.generateAuthUrl(
        VideoProvider.MICROSOFT_TEAMS,
        userId,
      );
      return ResponseBuilder.success(
        { authUrl },
        "Microsoft Calendar authorization URL generated",
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to generate Microsoft Calendar authorization URL",
      );
    }
  }
}
