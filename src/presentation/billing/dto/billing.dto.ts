import { IsEnum, IsOptional, IsString, IsIn } from "class-validator";
import { PlanType, BillingInterval, Currency } from "@/common";

export class InitCheckoutDto {
  @IsEnum(PlanType, {
    message: "plan must be one of: free, pro, enterprise",
  })
  plan!: PlanType;

  @IsOptional()
  @IsEnum(BillingInterval, {
    message: "interval must be one of: monthly, yearly",
  })
  interval: BillingInterval = BillingInterval.MONTHLY;

  @IsOptional()
  @IsIn(Object.values(Currency), {
    message: "currency is invalid",
  })
  currency?: string;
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
