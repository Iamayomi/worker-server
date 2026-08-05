import {
  IsString,
  IsOptional,
  IsNumber,
  IsUUID,
  IsNotEmpty,
  IsEnum,
  IsBoolean,
  IsEmail,
  Min,
  Max,
  IsObject,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ApplicationStatus, Currency, AccountType } from "@/common";

export class ApplySignupDto {
  @ApiProperty({ example: "strong-password" })
  @IsString()
  @IsNotEmpty()
  password!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  termsAccepted!: boolean;
}

export class ApplyJobDto {
  @ApiProperty({ example: "Jane" })
  @IsString()
  @IsNotEmpty()
  applicantFirstName!: string;

  @ApiProperty({ example: "Doe" })
  @IsString()
  @IsNotEmpty()
  applicantLastName!: string;

  @ApiProperty({ example: "talent@example.com" })
  @IsEmail()
  applicantEmail!: string;

  @ApiPropertyOptional({ example: "+2348000000000" })
  @IsOptional()
  @IsString()
  applicantPhone?: string;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  yearsOfExperience?: number;

  @ApiPropertyOptional({ example: "I would love to join your team..." })
  @IsOptional()
  @IsString()
  coverLetter?: string;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  proposedRate?: number;

  @ApiPropertyOptional({ enum: Currency, example: Currency.USD })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @ApiPropertyOptional({
    description:
      "URL of an uploaded CV (PDF). Optional; uploaded via POST /upload/cv.",
    example: "https://res.cloudinary.com/.../cv.pdf",
  })
  @IsOptional()
  @IsString()
  resumeUrl?: string;

  @ApiPropertyOptional({
    description:
      "Only required for guests. Creates the account and applies in one step.",
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ApplySignupDto)
  @IsObject()
  signup?: ApplySignupDto;
}

export class ApplicationIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class ListApplicationsQueryDto {
  @ApiPropertyOptional({
    description:
      "Filter by job (client pipeline). Only the job owner may pass this.",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsOptional()
  @IsUUID()
  jobId?: string;

  @ApiPropertyOptional({ enum: ApplicationStatus })
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @ApiPropertyOptional({
    description: "Page number",
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: "Items per page",
    example: 20,
    minimum: 1,
    maximum: 100,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class ListAllApplicationsQueryDto {
  @ApiPropertyOptional({ enum: ApplicationStatus })
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @ApiPropertyOptional({ enum: AccountType })
  @IsOptional()
  @IsEnum(AccountType)
  accountType?: AccountType;

  @ApiPropertyOptional({
    description: "Search by job title, applicant email or company name",
    example: "Engineer",
  })
  @IsOptional()
  @IsString()
  query?: string;

  @ApiPropertyOptional({
    description: "Page number",
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: "Items per page",
    example: 20,
    minimum: 1,
    maximum: 100,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class UpdateApplicationStatusDto {
  @ApiProperty({
    enum: ApplicationStatus,
    example: ApplicationStatus.SHORTLISTED,
  })
  @IsEnum(ApplicationStatus)
  toStatus!: ApplicationStatus;

  @ApiPropertyOptional({ example: "Great experience, moving forward" })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({
    description: "Required when rejecting",
    example: "Position has been filled",
  })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}
