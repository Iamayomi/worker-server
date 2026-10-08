import { Injectable } from "@nestjs/common";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class DisconnectOutlookUseCase {
  constructor(private readonly outlookService: MicrosoftOutlookService) {}

  async execute(userId: string): Promise<IApiResponse<{ connected: boolean }>> {
    try {
      await this.outlookService.disconnect(userId);
      return ResponseBuilder.success(
        { connected: false },
        "Outlook disconnected",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to disconnect Outlook");
    }
  }
}
