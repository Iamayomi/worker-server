import { Injectable } from "@nestjs/common";
import { MicrosoftCalendarService } from "@/infrastructure/microsoft/microsoft-calendar.service";
import { VideoProvider } from "@/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class DisconnectMicrosoftCalendarUseCase {
  constructor(
    private readonly microsoftCalendarService: MicrosoftCalendarService,
  ) {}

  async execute(userId: string): Promise<IApiResponse<{ connected: boolean }>> {
    try {
      await this.microsoftCalendarService.disconnect(
        userId,
        VideoProvider.MICROSOFT_TEAMS,
      );
      return ResponseBuilder.success(
        { connected: false },
        "Microsoft Calendar disconnected",
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to disconnect Microsoft Calendar",
      );
    }
  }
}
