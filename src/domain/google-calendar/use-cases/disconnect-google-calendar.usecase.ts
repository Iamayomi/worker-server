import { Injectable } from "@nestjs/common";
import { GoogleCalendarService } from "@/infrastructure/google-calendar/google-calendar.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class DisconnectGoogleCalendarUseCase {
  constructor(private readonly googleCalendarService: GoogleCalendarService) {}

  async execute(userId: string): Promise<IApiResponse<{ connected: boolean }>> {
    try {
      await this.googleCalendarService.disconnect(userId);
      return ResponseBuilder.success(
        { connected: false },
        "Google Calendar disconnected",
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to disconnect Google Calendar",
      );
    }
  }
}
