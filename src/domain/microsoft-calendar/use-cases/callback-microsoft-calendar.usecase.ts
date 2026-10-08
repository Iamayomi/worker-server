import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { MicrosoftCalendarService } from "@/infrastructure/microsoft/microsoft-calendar.service";
import { VideoProvider } from "@/common";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  MicrosoftCalendarCallbackInput,
  MicrosoftCalendarCallbackResult,
} from "../interface/microsoft-calendar.interface";

@Injectable()
export class CallbackMicrosoftCalendarUseCase {
  private readonly logger = new StructuredLogger(
    CallbackMicrosoftCalendarUseCase.name,
  );

  constructor(
    private readonly microsoftCalendarService: MicrosoftCalendarService,
  ) {}

  async execute(
    data: MicrosoftCalendarCallbackInput,
  ): Promise<IApiResponse<MicrosoftCalendarCallbackResult>> {
    try {
      const result = await this.microsoftCalendarService.callback(
        VideoProvider.MICROSOFT_TEAMS,
        data.code,
        data.state,
      );

      this.logger.info("Microsoft Calendar connected", {
        userId: result.userId,
      });

      return ResponseBuilder.success(
        {
          success: true,
          userId: result.userId,
          email: result.email,
        },
        "Microsoft Calendar connected successfully",
      );
    } catch (error) {
      this.logger.error("Microsoft Calendar callback failed", error);
      return ResponseBuilder.error(
        {
          success: false,
          userId: "",
        },
        400,
      );
    }
  }
}
