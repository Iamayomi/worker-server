import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import {
  PlanType,
  BillingInterval,
  SubscriptionStatus,
  InvoiceStatus,
} from "@/common";

export class AdminSummaryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  months?: number = 6;
}

export class AdminListSubscriptionsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;

  @IsOptional()
  @IsEnum(PlanType)
  plan?: PlanType;
}

export class AdminListInvoicesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsEnum(InvoiceStatus)
  status?: InvoiceStatus;
}

export class AdminSubscriptionIdParamDto {
  @IsUUID()
  id!: string;
}

export class AdminChangePlanDto {
  @IsEnum(PlanType, {
    message: "plan must be one of: free, starter, pro, enterprise",
  })
  plan!: PlanType;

  @IsEnum(BillingInterval, {
    message: "interval must be one of: monthly, yearly",
  })
  interval: BillingInterval = BillingInterval.MONTHLY;
}

export class AdminCreateSubscriptionDto {
  @IsString()
  @IsNotEmpty({ message: "user (email or id) is required" })
  user!: string;

  @IsEnum(PlanType, {
    message: "plan must be one of: free, starter, pro, enterprise",
  })
  plan!: PlanType;

  @IsOptional()
  @IsEnum(BillingInterval, {
    message: "interval must be one of: monthly, yearly",
  })
  interval: BillingInterval = BillingInterval.MONTHLY;

  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;
}

export class AdminUpdateSubscriptionDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "user must not be empty" })
  user?: string;

  @IsOptional()
  @IsEnum(PlanType, {
    message: "plan must be one of: free, starter, pro, enterprise",
  })
  plan?: PlanType;

  @IsOptional()
  @IsEnum(BillingInterval, {
    message: "interval must be one of: monthly, yearly",
  })
  interval?: BillingInterval;

  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;
}
