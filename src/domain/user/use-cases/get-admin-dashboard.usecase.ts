import { Injectable } from "@nestjs/common";
import { AccountType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AdminDashboardData } from "../interface/user.interface";

@Injectable()
export class GetAdminDashboardUseCase {
  private readonly logger = new StructuredLogger(GetAdminDashboardUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly referralRepo: ReferralRepository,
  ) {}

  async execute(): Promise<IApiResponse<AdminDashboardData>> {
    try {
      const stats = await this.userRepo.getUserStatistics();
      const talents = await this.userRepo.findByAccountType(AccountType.TALENT);
      const clients = await this.userRepo.findByAccountType(AccountType.CLIENT);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const newToday = await this.userRepo.countCreatedSince(today);

      const referralCounts = await this.referralRepo.countAllGroupedByStatus();
      const totalReferrals =
        referralCounts.pending +
        referralCounts.active +
        referralCounts.completed +
        referralCounts.cancelled;

      return ResponseBuilder.success(
        {
          total_users: stats.totalUsers,
          active_users: stats.activeUsers,
          new_users_today: newToday,
          total_talents: talents.length,
          total_clients: clients.length,
          referral_stats: {
            total_referrals: totalReferrals,
            active_referrals: referralCounts.active,
          },
          registration_chart: [],
        },
        "Admin dashboard retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get admin dashboard failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve admin dashboard",
      );
    }
  }
}
