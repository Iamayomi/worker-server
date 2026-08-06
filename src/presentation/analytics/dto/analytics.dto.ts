import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  IsEnum,
  MaxLength,
  IsBoolean,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { AnalyticsEventType, AnalyticsTargetType } from "@/common";

export class RecordAnalyticsEventDto {
  @ApiProperty({ enum: AnalyticsEventType })
  @IsEnum(AnalyticsEventType)
  @IsNotEmpty()
  eventType!: AnalyticsEventType;

  @ApiProperty({ enum: AnalyticsTargetType })
  @IsEnum(AnalyticsTargetType)
  @IsNotEmpty()
  targetType!: AnalyticsTargetType;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  targetId!: string;
}

export class AnalyticsQueryDto {
  @ApiPropertyOptional({
    example: 30,
    description: "Chart window in days (default 30)",
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(365)
  days?: number;
}

export class CreateHireRatingDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  applicationId!: string;

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsNumber()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional({ example: "Great candidate, would hire again." })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  review?: string;
}

export class UpdateAnalyticsPreferencesDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  weeklyEmailOptIn!: boolean;
}
