import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FraudSignalRepository } from "@/infrastructure/database/fraud-signal/fraud-signal.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { FraudSeverity, FraudSignalType, FraudSignalStatus } from "@/common";
import { FraudSignal } from "../entities/fraud-signal.entity";
import { RecordFraudSignalData } from "../interface/fraud.interface";
import { computeRiskScore, riskLevelForScore } from "./fraud-risk.util";

export interface RecordFraudSignalInput {
  userId: string;
  signalType: FraudSignalType;
  severity?: FraudSeverity;
  description?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  deviceInfo?: string;
}

@Injectable()
export class RecordFraudSignalUseCase {
  private readonly logger = new StructuredLogger(RecordFraudSignalUseCase.name);

  constructor(
    private readonly signalRepo: FraudSignalRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    data: RecordFraudSignalInput,
  ): Promise<IApiResponse<RecordFraudSignalData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const signal = await this.signalRepo.createFromDomain(
        FraudSignal.create({
          user_id: data.userId,
          user_email: user.email,
          signal_type: data.signalType,
          severity: data.severity ?? FraudSeverity.LOW,
          description: data.description,
          status: FraudSignalStatus.OPEN,
          metadata: data.metadata ?? null,
          ip_address: data.ipAddress ?? null,
          device_info: data.deviceInfo ?? null,
        }),
      );

      const severityCounts = await this.signalRepo.severityCountsByUser(
        data.userId,
      );
      const riskScore = computeRiskScore(severityCounts);
      const riskLevel = riskLevelForScore(riskScore);

      this.logger.warn("Fraud signal recorded", {
        userId: data.userId,
        signalType: data.signalType,
        severity: signal.severity,
        riskLevel,
      });

      return ResponseBuilder.success(
        { signal: signal.toJSON(), riskScore },
        `Fraud signal recorded. User risk level: ${riskLevel}`,
      );
    } catch (error) {
      this.logger.error("Record fraud signal failed", error);
      return ResponseBuilder.internalError("Failed to record fraud signal");
    }
  }
}
