import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { JobRiskStatus } from "@/common";

export class ListFlaggedJobsQueryDto {
  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 20;
}

export class JobIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  jobId!: string;
}

export class ReviewJobRiskDto {
  @ApiProperty({ enum: [JobRiskStatus.PASS, JobRiskStatus.BLOCKED] })
  @IsEnum([JobRiskStatus.PASS, JobRiskStatus.BLOCKED])
  status!: JobRiskStatus.PASS | JobRiskStatus.BLOCKED;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  adminNote?: string;
}
