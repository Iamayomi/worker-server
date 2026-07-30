import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  IsNumber,
  IsDateString,
  IsUUID,
  IsNotEmpty,
  Min,
  Max,
  MaxLength,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { EmploymentType, WorkPreference, JobStatus, Currency } from "@/common";

export class CreateJobDto {
  @ApiProperty({ example: "Senior Backend Engineer" })
  @IsString()
  @MaxLength(255)
  title!: string;

  @ApiProperty({ example: "We are looking for..." })
  @IsString()
  description!: string;

  @ApiProperty({ enum: EmploymentType, example: EmploymentType.FULL_TIME })
  @IsEnum(EmploymentType)
  employmentType!: EmploymentType;

  @ApiProperty({ enum: WorkPreference, example: WorkPreference.REMOTE })
  @IsEnum(WorkPreference)
  workPreference!: WorkPreference;

  @ApiProperty({ example: "Accra, Ghana" })
  @IsString()
  @MaxLength(255)
  location!: string;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  salaryMin?: number;

  @ApiPropertyOptional({ example: 80000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  salaryMax?: number;

  @ApiPropertyOptional({ enum: Currency, example: Currency.USD })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @ApiProperty({ example: ["Node.js", "TypeScript", "PostgreSQL"] })
  @IsArray()
  @IsString({ each: true })
  skillsRequired!: string[];

  @ApiPropertyOptional({ example: "5+ years" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  experienceRequired?: string;

  @ApiProperty({ example: "2026-12-31" })
  @IsDateString()
  expiresAt!: string;
}

export class UpdateJobDto {
  @ApiPropertyOptional({ example: "Senior Backend Engineer" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ example: "We are looking for..." })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: EmploymentType })
  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @ApiPropertyOptional({ enum: WorkPreference })
  @IsOptional()
  @IsEnum(WorkPreference)
  workPreference?: WorkPreference;

  @ApiPropertyOptional({ example: "Accra, Ghana" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  salaryMin?: number;

  @ApiPropertyOptional({ example: 80000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  salaryMax?: number;

  @ApiPropertyOptional({ enum: Currency, example: Currency.USD })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @ApiPropertyOptional({ example: ["Node.js", "TypeScript"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skillsRequired?: string[];

  @ApiPropertyOptional({ example: "5+ years" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  experienceRequired?: string;

  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;

  @ApiPropertyOptional({ example: "2026-12-31" })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class ListJobsQueryDto {
  @ApiPropertyOptional({ description: "Page number", example: 1, minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: "Items per page", example: 20, minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class JobIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}
