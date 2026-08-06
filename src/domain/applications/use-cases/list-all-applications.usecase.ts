import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListAllApplicationsData } from "../interface/application.interface";
import { ApplicationStatus, AccountType } from "@/common";

@Injectable()
export class ListAllApplicationsUseCase {
  private readonly logger = new StructuredLogger(
    ListAllApplicationsUseCase.name,
  );

  constructor(private readonly applicationRepo: ApplicationRepository) {}

  async execute(data: {
    status?: ApplicationStatus;
    accountType?: AccountType;
    query?: string;
    page?: number;
    limit?: number;
  }): Promise<IApiResponse<ListAllApplicationsData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 20, 100);
      const { items, total } = await this.applicationRepo.findAllPaginated({
        status: data.status,
        accountType: data.accountType,
        query: data.query,
        page,
        limit,
      });
      const stats = await this.applicationRepo.countAllStats();
      return ResponseBuilder.success(
        {
          applications: items,
          stats,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
        "Applications retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List all applications failed", error);
      return ResponseBuilder.internalError("Failed to retrieve applications");
    }
  }
}
