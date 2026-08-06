import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FraudSignalRepository } from "@/infrastructure/database/fraud-signal/fraud-signal.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { FraudSeverity, FraudSignalStatus, FraudSignalType } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ListFraudSignalsData } from "../interface/fraud.interface";

export interface ListFraudSignalsInput {
  status?: FraudSignalStatus;
  severity?: FraudSeverity;
  signalType?: FraudSignalType;
  userId?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListFraudSignalsUseCase {
  private readonly logger = new StructuredLogger(ListFraudSignalsUseCase.name);

  constructor(private readonly signalRepo: FraudSignalRepository) {}

  async execute(
    data: ListFraudSignalsInput,
  ): Promise<IApiResponse<ListFraudSignalsData>> {
    try {
      const { signals, total, byStatus, bySeverity } =
        await this.signalRepo.listPaginated(
          {
            status: data.status,
            severity: data.severity,
            signalType: data.signalType,
            userId: data.userId,
          },
          data.page,
          data.limit,
        );

      this.logger.debug("Fraud signals listed", { total, page: data.page });

      return ResponseBuilder.success({
        signals,
        pagination: buildPaginationMeta(total, data.page, data.limit),
        stats: { total, byStatus, bySeverity },
      });
    } catch (error) {
      this.logger.error("List fraud signals failed", error);
      return ResponseBuilder.internalError("Failed to list fraud signals");
    }
  }
}
