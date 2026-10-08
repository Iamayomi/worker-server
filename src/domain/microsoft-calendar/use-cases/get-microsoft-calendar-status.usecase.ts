import { Injectable } from "@nestjs/common";
import { MicrosoftCalendarService } from "@/infrastructure/microsoft/microsoft-calendar.service";
import { VideoProvider } from "@/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { MicrosoftCalendarStatusData } from "../interface/microsoft-calendar.interface";

@Injectable()
export class GetMicrosoftCalendarStatusUseCase {
  constructor(
    private readonly microsoftCalendarService: MicrosoftCalendarService,
  ) {}

  async execute(
    userId: string,
  ): Promise<IApiResponse<MicrosoftCalendarStatusData>> {
    try {
      const status = await this.microsoftCalendarService.status(
        userId,
        VideoProvider.MICROSOFT_TEAMS,
      );
      return ResponseBuilder.success(
        status,
        "Microsoft Calendar status retrieved",
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to retrieve Microsoft Calendar status",
      );
    }
  }
}
