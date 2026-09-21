import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { EmploymentType, WorkPreference } from "@/common";
import {
  SalaryBenchmarkData,
  SalaryBenchmarkParams,
} from "@/infrastructure/database/jobs/job.repository";

export interface GetSalaryBenchmarkInput {
  skill: string;
  location?: string;
  country?: string;
  employmentType?: EmploymentType;
  workPreference?: WorkPreference;
}

export interface GetSalaryBenchmarkData {
  benchmark: SalaryBenchmarkData | null;
  message: string;
}

@Injectable()
export class GetSalaryBenchmarkUseCase {
  private readonly logger = new StructuredLogger(
    GetSalaryBenchmarkUseCase.name,
  );

  constructor(private readonly jobRepo: JobRepository) {}

  async execute(
    data: GetSalaryBenchmarkInput,
  ): Promise<IApiResponse<GetSalaryBenchmarkData>> {
    try {
      const params: SalaryBenchmarkParams = {
        skill: data.skill,
        location: data.location,
        country: data.country,
        employmentType: data.employmentType,
        workPreference: data.workPreference,
      };

      const benchmark = await this.jobRepo.getSalaryBenchmark(params);

      if (!benchmark) {
        return ResponseBuilder.success(
          {
            benchmark: null,
            message: `No salary data found for "${data.skill}"${data.location ? ` in ${data.location}` : ""}${data.country ? `, ${data.country}` : ""}. Try a broader search.`,
          },
          "No benchmark data available",
        );
      }

      const locationStr = data.location
        ? ` in ${data.location}${data.country ? `, ${data.country}` : ""}`
        : data.country
          ? ` in ${data.country}`
          : "";

      return ResponseBuilder.success(
        {
          benchmark,
          message: `Salary benchmark for "${data.skill}"${locationStr} based on ${benchmark.sampleSize} job posting(s)`,
        },
        "Salary benchmark retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get salary benchmark failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve salary benchmark",
      );
    }
  }
}
