import { Injectable } from "@nestjs/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { LivenessData } from "@/domain/health/interface/health.interface";

@Injectable()
export class LivenessCheckUseCase {
  execute(): IApiResponse<LivenessData> {
    return ResponseBuilder.success(
      {
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      },
      "Process is alive",
    );
  }
}
