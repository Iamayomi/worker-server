import { Injectable } from "@nestjs/common";
import { GoogleCalendarService } from "@/infrastructure/google-calendar/google-calendar.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GoogleCalendarStatusData } from "../interface/google-calendar.interface";

@Injectable()
export class GetGoogleCalendarStatusUseCase {
  constructor(private readonly googleCalendarService: GoogleCalendarService) {}

  async execute(
    userId: string,
  ): Promise<IApiResponse<GoogleCalendarStatusData>> {
    try {
      const status = await this.googleCalendarService.getConnection(userId);
      return ResponseBuilder.success(
        status,
        "Google Calendar status retrieved",
      );
    } catch {
      return ResponseBuilder.internalError(
        "Failed to retrieve Google Calendar status",
      );
    }
  }
}
