import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AccountLinkRepository } from "@/infrastructure/database/account-link/account-link.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AccountLinkType } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { DetectDuplicatesData } from "../interface/duplicate.interface";

export interface DetectDuplicatesInput {
  page: number;
  limit: number;
}

@Injectable()
export class DetectDuplicateAccountsUseCase {
  private readonly logger = new StructuredLogger(
    DetectDuplicateAccountsUseCase.name,
  );

  constructor(private readonly linkRepo: AccountLinkRepository) {}

  async execute(
    data: DetectDuplicatesInput,
  ): Promise<IApiResponse<DetectDuplicatesData>> {
    try {
      const linkTypes = [
        AccountLinkType.EMAIL,
        AccountLinkType.PHONE,
        AccountLinkType.DEVICE,
        AccountLinkType.IP,
      ];

      const { groups, total } = await this.linkRepo.findDuplicateGroups(
        linkTypes,
        data.page,
        data.limit,
      );

      this.logger.debug("Duplicate groups detected", { total });

      return ResponseBuilder.success({
        groups,
        total,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("Detect duplicate accounts failed", error);
      return ResponseBuilder.internalError(
        "Failed to detect duplicate accounts",
      );
    }
  }
}
