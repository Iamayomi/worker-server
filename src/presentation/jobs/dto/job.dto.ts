import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  IsNumber,
  IsDateString,
  IsUUID,
  IsNotEmpty,
  IsBoolean,
  IsEmail,
  IsUrl,
  Min,
  Max,
  MaxLength,
  IsObject,
  ValidateNested,
  IsIn,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  EmploymentType,
  WorkPreference,
  JobStatus,
  Currency,
  ApplicationType,
} from "@/common";

export class JobSignupDto {
  @ApiProperty({ example: "client@example.com" })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: "Jane" })
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ example: "Doe" })
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @ApiProperty({ example: "Acme Corp" })
  @IsString()
  @IsNotEmpty()
  companyName!: string;

  @ApiProperty({ example: "strong-password" })
  @IsString()
  @IsNotEmpty()
  password!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  termsAccepted!: boolean;
}

export class CreateJobDto {
  @ApiProperty({ example: "Senior Backend Engineer" })
  @IsString()
  @MaxLength(255)
  title!: string;

  @ApiProperty({ example: "We are looking for..." })
  @IsString()
  description!: string;

  @ApiPropertyOptional({ example: "Engineering" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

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

  @ApiPropertyOptional({ example: "Ghana" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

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

  @ApiPropertyOptional({ example: 1500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @ApiProperty({ example: ["Node.js", "TypeScript", "PostgreSQL"] })
  @IsArray()
  @IsString({ each: true })
  skillsRequired!: string[];

  @ApiPropertyOptional({ example: "5+ years" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  experienceRequired?: string;

  @ApiPropertyOptional({ enum: JobStatus, example: JobStatus.DRAFT })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;

  @ApiPropertyOptional({
    enum: ApplicationType,
    example: ApplicationType.EASY_APPLY,
    description:
      "How applicants apply: in-app (easy_apply), email, or an external link. Defaults to easy_apply.",
  })
  @IsOptional()
  @IsEnum(ApplicationType)
  applicationType?: ApplicationType;

  @ApiPropertyOptional({
    example: "jobs@acme.com",
    description: "Required when applicationType is email.",
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  applicationEmail?: string;

  @ApiPropertyOptional({
    example: "https://acme.com/careers",
    description: "Required when applicationType is external_link.",
  })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  applicationExternalUrl?: string;

  @ApiProperty({ example: "2026-12-31" })
  @IsDateString()
  expiresAt!: string;

  @ApiPropertyOptional({
    description:
      "Only required for guests. Creates the client account and job in one step.",
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => JobSignupDto)
  @IsObject()
  signup?: JobSignupDto;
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

  @ApiPropertyOptional({ example: "Engineering" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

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

  @ApiPropertyOptional({ example: "Ghana" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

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

  @ApiPropertyOptional({ example: 1500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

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

  @ApiPropertyOptional({ enum: ApplicationType })
  @IsOptional()
  @IsEnum(ApplicationType)
  applicationType?: ApplicationType;

  @ApiPropertyOptional({ example: "jobs@acme.com" })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  applicationEmail?: string;

  @ApiPropertyOptional({ example: "https://acme.com/careers" })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  applicationExternalUrl?: string;

  @ApiPropertyOptional({ example: "2026-12-31" })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class ListJobsQueryDto {
  @ApiPropertyOptional({ description: "Search keyword", example: "engineer" })
  @IsOptional()
  @IsString()
  query?: string;

  @ApiPropertyOptional({
    description: "Filter by client profile id (company)",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsOptional()
  @IsUUID()
  clientProfileId?: string;

  @ApiPropertyOptional({ description: "Job category", example: "Engineering" })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: "Location keyword", example: "London" })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ enum: EmploymentType })
  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @ApiPropertyOptional({ enum: WorkPreference })
  @IsOptional()
  @IsEnum(WorkPreference)
  workPreference?: WorkPreference;

  @ApiPropertyOptional({ description: "Experience keyword", example: "Senior" })
  @IsOptional()
  @IsString()
  experience?: string;

  @ApiPropertyOptional({
    description: "Sort order",
    enum: ["newest", "salary"],
    example: "newest",
  })
  @IsOptional()
  @IsString()
  sort?: "newest" | "salary";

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

export class ListMyJobsQueryDto {
  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;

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

export class ListAllJobsQueryDto {
  @ApiPropertyOptional({
    description: "Search by title, company or owner email",
    example: "engineer",
  })
  @IsOptional()
  @IsString()
  query?: string;

  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;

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

export class JobIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class JobSlugParamsDto {
  @ApiProperty({ example: "senior-backend-engineer" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  slug!: string;
}

export class JobAnalyticsQueryDto {
  @ApiPropertyOptional({ enum: [7, 14, 30], default: 14 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsIn([7, 14, 30])
  days?: number;

  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;

  @ApiPropertyOptional({ enum: ["mine"] })
  @IsOptional()
  @IsIn(["mine"])
  scope?: "mine";
}
