import { IsEnum, IsNotEmpty, IsOptional } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PlanType, Currency } from "@/common";

export class InitCheckoutDto {
  @ApiProperty({ enum: PlanType, description: "The plan to subscribe to" })
  @IsEnum(PlanType)
  @IsNotEmpty()
  plan: PlanType;

  @ApiPropertyOptional({
    enum: Currency,
    default: Currency.NGN,
    description: "Currency for the checkout. Defaults to NGN.",
  })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;
}

export class WebhookEventDto {
  @ApiPropertyOptional({ description: "Flutterwave webhook event name" })
  @IsOptional()
  event?: string;

  @ApiPropertyOptional({
    type: Object,
    description: "Flutterwave event payload",
  })
  @IsOptional()
  data?: Record<string, any>;
}
