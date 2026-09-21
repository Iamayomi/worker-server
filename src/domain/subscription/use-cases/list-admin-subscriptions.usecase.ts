import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AdminListSubscriptionsData } from "../interface/admin-subscription.interface";

export interface AdminListSubscriptionsInput {
  page: number;
  limit: number;
  status?: string;
  plan?: string;
}

@Injectable()
export class ListAdminSubscriptionsUseCase {
  constructor(private readonly subscriptionRepo: SubscriptionRepository) {}

  async execute(
    input: AdminListSubscriptionsInput,
  ): Promise<IApiResponse<AdminListSubscriptionsData>> {
    try {
      const safePage = Math.max(1, input.page);
      const safeLimit = Math.min(100, Math.max(1, input.limit));

      const { items, total } = await this.subscriptionRepo.findAdminPaginated({
        page: safePage,
        limit: safeLimit,
        status: input.status,
        plan: input.plan,
      });

      return ResponseBuilder.success(
        {
          subscriptions: items,
          pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
          },
        },
        "Subscriptions retrieved",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to retrieve subscriptions");
    }
  }
}
