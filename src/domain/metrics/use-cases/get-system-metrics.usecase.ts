import { Injectable } from "@nestjs/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { RequestMetricsPolicy } from "../policies/request-metrics-policy";
import { SystemMetricsData } from "../interface/metrics.interface";

@Injectable()
export class GetSystemMetricsUseCase {
  constructor(private readonly requestMetricsStore: RequestMetricsPolicy) {}

  execute(): IApiResponse<SystemMetricsData> {
    return ResponseBuilder.success(
      this.requestMetricsStore.snapshot(),
      "System metrics retrieved successfully",
    );
  }
}
