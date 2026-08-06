import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FraudSignalRepository } from "@/infrastructure/database/fraud-signal/fraud-signal.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GetFraudRiskScoreData } from "../interface/fraud.interface";
import { computeRiskScore, riskLevelForScore } from "./fraud-risk.util";

export interface GetFraudRiskScoreInput {
  userId: string;
}

@Injectable()
export class GetFraudRiskScoreUseCase {
  private readonly logger = new StructuredLogger(GetFraudRiskScoreUseCase.name);

  constructor(
    private readonly signalRepo: FraudSignalRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    data: GetFraudRiskScoreInput,
  ): Promise<IApiResponse<GetFraudRiskScoreData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const [openSignals, severityCounts] = await Promise.all([
        this.signalRepo.countOpenByUser(data.userId),
        this.signalRepo.severityCountsByUser(data.userId),
      ]);

      const riskScore = computeRiskScore(severityCounts);

      this.logger.debug("Fraud risk score computed", {
        userId: data.userId,
        riskScore,
      });

      return ResponseBuilder.success({
        userId: data.userId,
        riskScore,
        riskLevel: riskLevelForScore(riskScore),
        openSignals,
        breakdown: severityCounts,
      });
    } catch (error) {
      this.logger.error("Get fraud risk score failed", error);
      return ResponseBuilder.internalError("Failed to get fraud risk score");
    }
  }
}
