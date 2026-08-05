import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { ListAllReferralsQueryDto } from "@/presentation/referral/dto";
import { ListAllReferralsData } from "../interface/referral.interface";

/**
 * ListAllReferralsUseCase
 * Admin listing of every referral across all partners, joined with the
 * partner's email. Supports filtering by status, referred account type and a
 * partial match on the partner email, plus pagination.
 */
@Injectable()
export class ListAllReferralsUseCase {
  private readonly logger = new StructuredLogger(ListAllReferralsUseCase.name);

  constructor(private readonly referralRepo: ReferralRepository) {}

  async execute(
    query: ListAllReferralsQueryDto,
  ): Promise<IApiResponse<ListAllReferralsData>> {
    try {
      const page = query.page || 1;
      const limit = query.limit || 20;

      const { referrals, total } = await this.referralRepo.findAllPaginated(
        {
          status: query.status,
          accountType: query.accountType,
          partnerEmail: query.partnerEmail,
        },
        page,
        limit,
      );

      const byStatus = await this.referralRepo.countAllGroupedByStatus();
      const stats = {
        total: Object.values(byStatus).reduce((sum, n) => sum + n, 0),
        byStatus,
      };

      return ResponseBuilder.success(
        {
          referrals,
          stats,
          pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit),
          },
        },
        "Referrals retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List all referrals failed", error);
      return ResponseBuilder.internalError("Failed to retrieve referrals");
    }
  }
}
