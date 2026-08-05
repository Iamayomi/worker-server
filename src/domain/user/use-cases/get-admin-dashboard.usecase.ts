import { Injectable } from "@nestjs/common";
import { AccountType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AdminDashboardData,
  RegistrationChartEntry,
} from "../interface/user.interface";

const DEFAULT_CHART_DAYS = 14;

export interface GetAdminDashboardInput {
  days?: number;
  accountType?: AccountType;
}

@Injectable()
export class GetAdminDashboardUseCase {
  private readonly logger = new StructuredLogger(GetAdminDashboardUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly referralRepo: ReferralRepository,
  ) {}

  private buildRegistrationChart(
    rows: { date: string; count: string }[],
    days: number,
  ): RegistrationChartEntry[] {
    const byDate = new Map<string, number>();
    for (const row of rows) {
      const count = Number(row.count);
      if (!Number.isNaN(count)) byDate.set(row.date, count);
    }

    const chart: RegistrationChartEntry[] = [];
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    for (let i = days - 1; i >= 0; i--) {
      const day = new Date(today);
      day.setUTCDate(today.getUTCDate() - i);
      const key = day.toISOString().slice(0, 10);
      chart.push({ date: key, count: byDate.get(key) ?? 0 });
    }
    return chart;
  }

  async execute(
    input: GetAdminDashboardInput = {},
  ): Promise<IApiResponse<AdminDashboardData>> {
    try {
      const days = input.days ?? DEFAULT_CHART_DAYS;
      const accountType = input.accountType;

      const stats = await this.userRepo.getUserStatistics(accountType);
      const talents = await this.userRepo.findByAccountType(AccountType.TALENT);
      const clients = await this.userRepo.findByAccountType(AccountType.CLIENT);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const newToday = await this.userRepo.countCreatedSince(
        today,
        accountType,
      );

      const registrationRows = await this.userRepo.countRegistrationsByDay(
        days,
        accountType,
      );
      const registrationChart = this.buildRegistrationChart(
        registrationRows,
        days,
      );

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
          total_talents:
            accountType === AccountType.CLIENT ? 0 : talents.length,
          total_clients:
            accountType === AccountType.TALENT ? 0 : clients.length,
          referral_stats: {
            total_referrals: totalReferrals,
            active_referrals: referralCounts.active,
          },
          registration_chart: registrationChart,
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
