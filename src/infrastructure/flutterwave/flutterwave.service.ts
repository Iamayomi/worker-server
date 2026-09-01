import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EnvironmentConfig } from "@/config";
import { StructuredLogger } from "@/common";

/**
 * InitiateCheckoutInput
 * Payload for creating a hosted Flutterwave payment link tied to a payment plan.
 */
export interface FlutterwaveInitiatePayload {
  tx_ref: string;
  amount: number;
  currency: string;
  customer: { email: string; name?: string };
  payment_plan: number;
  redirect_url?: string;
  meta?: Record<string, any>;
  payment_options?: string;
}

export interface FlutterwaveInitiateResult {
  tx_ref: string;
  link: string;
  id: number;
  amount: number;
  currency: string;
  status: string;
}

/**
 * FlutterwaveService
 * Thin HTTP wrapper around the Flutterwave v3 API using the global fetch client.
 */
@Injectable()
export class FlutterwaveService {
  private readonly logger = new StructuredLogger(FlutterwaveService.name);

  constructor(
    @Inject(ConfigService)
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {}

  private get baseUrl(): string {
    return this.configService.get<string>("flutterwave.base_url", {
      infer: true,
    });
  }

  private get secretKey(): string {
    return this.configService.get<string>("flutterwave.secret_key", {
      infer: true,
    });
  }

  private async request<T = any>(
    path: string,
    body?: Record<string, any>,
    method: "POST" | "GET" | "PUT" = "POST",
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const json = await res.json();

    if (!res.ok || (json && json.status !== "success")) {
      this.logger.error("Flutterwave request failed", {
        path,
        status: res.status,
        response: json,
      });
      throw new Error(json?.message || "Flutterwave request failed");
    }

    return json.data as T;
  }

  /**
   * Initiates a hosted payment via Flutterwave Standard.
   * Returns the hosted checkout link and the transaction id.
   */
  async initiatePayment(
    payload: FlutterwaveInitiatePayload,
  ): Promise<FlutterwaveInitiateResult> {
    const data = await this.request<{
      link: string;
      id: number;
      amount: number;
      currency: string;
      status: string;
      tx_ref: string;
    }>("/payments", {
      tx_ref: payload.tx_ref,
      amount: payload.amount,
      currency: payload.currency,
      redirect_url: payload.redirect_url,
      payment_options: payload.payment_options || "card",
      payment_plan: payload.payment_plan,
      customer: payload.customer,
      meta: payload.meta,
    });

    return {
      tx_ref: payload.tx_ref,
      link: data.link,
      id: data.id,
      amount: data.amount,
      currency: data.currency,
      status: data.status,
    };
  }

  /**
   * Verifies a transaction by tx_ref to confirm its final status.
   */
  async verifyTransaction(txRef: string): Promise<any> {
    return await this.request<any>(
      `/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`,
    );
  }

  /**
   * Fetches the live conversion rate from NGN to a target currency using
   * Flutterwave's rate endpoint. The rate is expressed as how many units of the
   * target currency equal one NGN (target-per-NGN), so a base NGN amount can be
   * converted by multiplying. Throws when the rate endpoint is unavailable.
   */
  async getConversionRateTo(targetCurrency: string): Promise<number> {
    const data = await this.request<{
      rate: number;
      source: { currency: string; amount: number };
      destination: { currency: string; amount: number };
    }>(
      `/transfers/rates?source_currency=NGN&destination_currency=${encodeURIComponent(targetCurrency)}&amount=1`,
      undefined,
      "GET",
    );
    if (!data || typeof data.rate !== "number" || data.rate <= 0) {
      throw new Error("Unable to fetch live conversion rate");
    }
    return data.rate;
  }

  /**
   * Cancels a customer subscription by its Flutterwave subscriber id.
   */
  async cancelSubscription(subscriberId: number): Promise<any> {
    return await this.request<any>(
      `/subscriptions/${subscriberId}/cancel`,
      undefined,
      "PUT",
    );
  }
}
