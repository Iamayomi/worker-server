import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomUUID } from "crypto";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";
import { PlanType, BillingInterval } from "@/common";
import { getPlanPrice } from "@/domain/subscription/policies/subscription.policy";
import {
  PlanDefinition,
  FlutterwaveWebhookPayload,
} from "@/domain/billing/interface/billing.interface";

interface InitiatePlanResult {
  checkoutUrl: string;
  txRef: string;
}

/**
 * FlutterwaveService
 * Thin client over the Flutterwave v3 API. Handles initiating a payment-plan
 * subscription (recurring billing) and verifying webhooks. Plans are created
 * in NGN only; Flutterwave converts the charge to the card's currency at
 * checkout (merchant is settled in NGN). Plan definitions and state
 * transitions live in the billing use cases so this stays a plain adapter.
 */
@Injectable()
export class FlutterwaveService {
  private readonly logger = new StructuredLogger(FlutterwaveService.name);
  private readonly secretKey: string;
  private readonly publicKey: string;
  private readonly baseUrl: string;
  private readonly secretHash: string;
  private readonly webhookUrl: string;
  private readonly frontendUrl: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {
    this.secretKey =
      this.configService.get("flutterwave.secret_key", { infer: true }) || "";
    this.publicKey =
      this.configService.get("flutterwave.public_key", { infer: true }) || "";
    this.baseUrl =
      this.configService.get("flutterwave.base_url", { infer: true }) ||
      "https://api.flutterwave.com/v3";
    this.secretHash =
      this.configService.get("flutterwave.secret_hash", { infer: true }) || "";
    this.webhookUrl =
      this.configService.get("flutterwave.webhook_url", { infer: true }) || "";
    this.frontendUrl =
      this.configService.get("app.frontend_url", { infer: true }) ||
      "http://localhost:3000";
  }

  /**
   * Resolve amount + currency for a plan/interval. Amounts are NGN
   * (`policies/subscription.policy.ts`); the Flutterwave payment-plan id is optional
   * (recurring re-bill). Flutterwave converts NGN to the card currency at
   * checkout, so billing is always NGN.
   */
  resolvePlan(plan: PlanType, interval: BillingInterval): PlanDefinition {
    const plans = this.configService.get<PlanDefinition["planId"]>(
      "flutterwave.plans",
      { infer: true },
    ) as unknown as Record<string, string> | undefined;

    const planIdMap: Record<string, string | undefined> = {
      starter_monthly: plans?.starter_monthly,
      starter_yearly: plans?.starter_yearly,
      pro_monthly: plans?.pro_monthly,
      pro_yearly: plans?.pro_yearly,
      enterprise_monthly: plans?.enterprise_monthly,
      enterprise_yearly: plans?.enterprise_yearly,
    };

    const price = getPlanPrice(plan, interval);
    const key = `${plan}_${interval}`;

    const description =
      plan === PlanType.ENTERPRISE
        ? "Worker Enterprise subscription"
        : plan === PlanType.PRO
          ? "Worker Pro subscription"
          : "Worker Starter subscription";

    return {
      plan,
      interval,
      planId: planIdMap[key],
      amount: price.amount,
      currency: price.currency,
      description,
    };
  }

  async initiatePlanSubscription(input: {
    userId: string;
    email: string;
    name?: string;
    plan: PlanType;
    interval: BillingInterval;
  }): Promise<InitiatePlanResult> {
    const def = this.resolvePlan(input.plan, input.interval);
    const txRef = `WORKER-${input.userId.slice(0, 8).toUpperCase()}-${randomUUID()
      .replace(/-/g, "")
      .slice(0, 12)}`;

    const body = {
      tx_ref: txRef,
      amount: def.amount,
      currency: def.currency,
      redirect_url: `${this.frontendUrl}/billing?checkout=success&tx_ref=${txRef}`,
      customer: {
        email: input.email,
        name: input.name,
      },
      ...(def.planId ? { payment_plan: def.planId } : {}),
      meta: {
        userId: input.userId,
        plan: input.plan,
        interval: input.interval,
      },
    };

    try {
      const res = await fetch(`${this.baseUrl}/payments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        this.logger.error("Flutterwave initiate failed", null, {
          status: res.status,
          body: text,
        });
        throw new Error(`Flutterwave API error: ${res.status}`);
      }

      const data = await res.json();
      const link = data?.data?.link;
      if (!link) {
        throw new Error("Flutterwave returned no checkout link");
      }
      return { checkoutUrl: link, txRef };
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Flutterwave")) {
        throw error;
      }
      this.logger.error("Flutterwave initiate exception", error);
      throw new Error("Failed to create checkout session");
    }
  }

  /**
   * One-time payment (no `payment_plan`) for the Verified badge. tx_refs are
   * prefixed `BADGE-` so the webhook can route them to the badge finalizer
   * instead of the subscription activator.
   */
  async initiateBadgePayment(input: {
    userId: string;
    email: string;
    name?: string;
    tier: string;
    amount: number;
  }): Promise<InitiatePlanResult> {
    const txRef = `BADGE-${input.userId.slice(0, 8).toUpperCase()}-${randomUUID()
      .replace(/-/g, "")
      .slice(0, 12)}`;

    const body = {
      tx_ref: txRef,
      amount: input.amount,
      currency: "NGN",
      redirect_url: `${this.frontendUrl}/profile/badge?checkout=success&tx_ref=${txRef}`,
      customer: {
        email: input.email,
        name: input.name,
      },
      meta: {
        userId: input.userId,
        type: "badge",
        tier: input.tier,
      },
    };

    try {
      const res = await fetch(`${this.baseUrl}/payments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        this.logger.error("Flutterwave badge initiate failed", null, {
          status: res.status,
          body: text,
        });
        throw new Error(`Flutterwave API error: ${res.status}`);
      }

      const data = await res.json();
      const link = data?.data?.link;
      if (!link) {
        throw new Error("Flutterwave returned no checkout link");
      }
      return { checkoutUrl: link, txRef };
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Flutterwave")) {
        throw error;
      }
      this.logger.error("Flutterwave badge initiate exception", error);
      throw new Error("Failed to create checkout session");
    }
  }

  /**
   * Verify a transaction is genuinely paid (idempotent, server-to-server).
   */
  async verifyTransaction(txRef: string): Promise<{
    verified: boolean;
    transactionId?: number;
    status?: string;
    amount?: number;
    currency?: string;
  } | null> {
    try {
      const res = await fetch(
        `${this.baseUrl}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${this.secretKey}` },
        },
      );
      if (!res.ok) {
        this.logger.error("Flutterwave verify failed", null, {
          status: res.status,
        });
        return null;
      }
      const data = await res.json();
      const tx = data?.data;
      if (!tx) return null;
      return {
        verified: data?.status === "success" && tx?.status === "successful",
        transactionId: tx.id,
        status: tx.status,
        amount: tx.amount ? Number(tx.amount) : undefined,
        currency: tx.currency,
      };
    } catch (error) {
      this.logger.error("Flutterwave verify exception", error);
      return null;
    }
  }

  /**
   * Validate the webhook signature.
   * Flutterwave sends the `verify-hash`/`verif-hash` header containing the
   * secret hash configured on the dashboard, so a direct constant-time
   * comparison is the primary check. An HMAC-SHA256 fallback is kept for
   * senders that sign the raw JSON body instead.
   */
  validateWebhookSignature(
    payload: FlutterwaveWebhookPayload,
    signature: string,
  ): boolean {
    if (!signature) return false;
    if (!this.secretHash) return false;
    if (this.constantTimeEqual(signature, this.secretHash)) return true;
    const expected = createHmac("sha256", this.secretHash)
      .update(JSON.stringify(payload))
      .digest("hex");
    return this.constantTimeEqual(expected, signature);
  }

  /**
   * Cancel a recurring Flutterwave subscription. Best-effort: callers should
   * still apply the local cancellation even if the remote call fails (e.g.
   * test keys, already-cancelled, or no flw subscription id yet).
   */
  async cancelRemoteSubscription(
    flwSubscriptionId: string | null | undefined,
  ): Promise<boolean> {
    if (!flwSubscriptionId) return false;
    try {
      const res = await fetch(
        `${this.baseUrl}/subscriptions/${encodeURIComponent(flwSubscriptionId)}/cancel`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${this.secretKey}`,
            "Content-Type": "application/json",
          },
        },
      );
      if (!res.ok) {
        const text = await res.text();
        this.logger.error("Flutterwave cancel failed", null, {
          status: res.status,
          body: text,
        });
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error("Flutterwave cancel exception", error);
      return false;
    }
  }

  get frontendRedirect(): string {
    return this.frontendUrl;
  }

  private constantTimeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }
}
