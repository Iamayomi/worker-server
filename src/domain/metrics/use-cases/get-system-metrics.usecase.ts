import { Injectable } from "@nestjs/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { RequestMetricsService } from "../request-metrics.service";
import { SystemMetricsData } from "../interface/metrics.interface";

@Injectable()
export class GetSystemMetricsUseCase {
  constructor(private readonly requestMetricsStore: RequestMetricsService) {}

  execute(): IApiResponse<SystemMetricsData> {
    return ResponseBuilder.success(
      this.requestMetricsStore.snapshot(),
      "System metrics retrieved successfully",
    );
  }
}
