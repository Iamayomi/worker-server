import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  PlanType,
  SubscriptionStatus,
  BillingInterval,
  AccountType,
} from "@/common";
import { getPlanPrice } from "../policies/subscription.policy";
import { AdminSubscriptionMutationData } from "../interface/admin-subscription.interface";

export interface AdminCreateSubscriptionInput {
  user: string;
  plan: PlanType;
  interval: BillingInterval;
  status?: SubscriptionStatus;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function periodEndFrom(from: Date, interval: BillingInterval): Date {
  const end = new Date(from);
  if (interval === BillingInterval.YEARLY) {
    end.setFullYear(end.getFullYear() + 1);
  } else {
    end.setMonth(end.getMonth() + 1);
  }
  return end;
}

@Injectable()
export class AdminCreateSubscriptionUseCase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    input: AdminCreateSubscriptionInput,
  ): Promise<IApiResponse<AdminSubscriptionMutationData>> {
    try {
      const user = UUID_RE.test(input.user)
        ? await this.userRepo.findByIdDomain(input.user)
        : await this.userRepo.findByEmail(input.user.trim().toLowerCase());

      if (!user || !user.id) {
        return ResponseBuilder.notFound("User not found");
      }
      if (user.account_type === AccountType.ADMIN) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Cannot assign a subscription to an admin account",
          ),
        );
      }

      const price = getPlanPrice(input.plan, input.interval);
      const status = input.status ?? SubscriptionStatus.ACTIVE;
      const now = new Date();
      const periodEnd = periodEndFrom(now, input.interval);

      const created = await this.subscriptionRepo.createDomain({
        user_id: user.id,
        plan: input.plan,
        status,
        interval: input.interval,
        amount: price.amount,
        currency: price.currency,
        current_period_start: now,
        current_period_end: periodEnd,
        cancel_at_period_end: false,
        trial_ends_at:
          status === SubscriptionStatus.TRIALING ? periodEnd : null,
        cancelled_at: null,
      });

      return ResponseBuilder.success(
        {
          id: created.id,
          userId: user.id,
          userEmail: user.email,
          plan: created.plan,
          status: created.status,
          interval: created.interval,
          amount: created.amount,
          currency: created.currency,
        },
        "Subscription created",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to create subscription");
    }
  }
}
