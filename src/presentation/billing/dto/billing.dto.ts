import { IsEnum, IsOptional, IsString } from "class-validator";
import { PlanType, BillingInterval } from "@/common";

export class InitCheckoutDto {
  @IsEnum(PlanType, {
    message: "plan must be one of: free, starter, pro, enterprise",
  })
  plan!: PlanType;

  @IsOptional()
  @IsEnum(BillingInterval, {
    message: "interval must be one of: monthly, yearly",
  })
  interval: BillingInterval = BillingInterval.MONTHLY;
}

export class ListInvoicesQueryDto {
  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;
}

export class VerifyCheckoutQueryDto {
  @IsString()
  tx_ref!: string;
}
