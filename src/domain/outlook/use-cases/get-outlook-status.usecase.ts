import { Injectable } from "@nestjs/common";
import { MicrosoftOutlookService } from "@/infrastructure/microsoft/microsoft-outlook.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { OutlookStatusData } from "../interface/outlook.interface";

@Injectable()
export class GetOutlookStatusUseCase {
  constructor(private readonly outlookService: MicrosoftOutlookService) {}

  async execute(userId: string): Promise<IApiResponse<OutlookStatusData>> {
    try {
      const status = await this.outlookService.getConnection(userId);
      return ResponseBuilder.success(status, "Outlook status retrieved");
    } catch {
      return ResponseBuilder.internalError("Failed to retrieve Outlook status");
    }
  }
}
