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
import { Subscription } from "../entities/subscription.entity";
import { AdminSubscriptionMutationData } from "../interface/admin-subscription.interface";

export interface AdminUpdateSubscriptionInput {
  subscriptionId: string;
  user?: string;
  plan?: PlanType;
  interval?: BillingInterval;
  status?: SubscriptionStatus;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AdminUpdateSubscriptionUseCase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    input: AdminUpdateSubscriptionInput,
  ): Promise<IApiResponse<AdminSubscriptionMutationData>> {
    try {
      const sub = await this.subscriptionRepo.findDomainById(
        input.subscriptionId,
      );
      if (!sub || !sub.id) {
        return ResponseBuilder.notFound("Subscription not found");
      }

      let userId = sub.user_id;
      if (input.user) {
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
        userId = user.id;
      }

      const owner = await this.userRepo.findByIdDomain(userId);

      const plan = input.plan ?? sub.plan;
      const interval = input.interval ?? sub.interval;
      const status = input.status ?? sub.status;
      const price = getPlanPrice(plan, interval);

      const updated = Subscription.create({
        ...sub.snapshot(),
        user_id: userId,
        plan,
        interval,
        status,
        amount: price.amount,
        currency: price.currency,
        cancelled_at:
          status === SubscriptionStatus.CANCELED
            ? (sub.cancelled_at ?? new Date())
            : null,
      });

      await this.subscriptionRepo.updateFromPersistence(sub.id, updated);

      return ResponseBuilder.success(
        {
          id: sub.id,
          userId,
          userEmail: owner?.email ?? null,
          plan,
          status,
          interval,
          amount: price.amount,
          currency: price.currency,
        },
        "Subscription updated",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to update subscription");
    }
  }
}
