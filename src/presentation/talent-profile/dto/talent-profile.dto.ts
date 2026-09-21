import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { EmploymentType, ProfileVisibility, WorkPreference } from "@/common";

export class UpdateTalentProfileVisibilityDto {
  @ApiProperty({ enum: ProfileVisibility, example: ProfileVisibility.PUBLIC })
  @IsEnum(ProfileVisibility)
  visibility!: ProfileVisibility;
}

export class UpdateTalentProfileDto {
  @ApiPropertyOptional({ example: "John", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ example: "Doe", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({ example: "Nigeria", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ example: "Lagos", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  stateOfResidence?: string;

  @ApiPropertyOptional({ example: "female", maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  gender?: string;

  @ApiPropertyOptional({ example: "+2348012345678", maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: "Senior Software Engineer", maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  professionalTitle?: string;

  @ApiPropertyOptional({
    example: "Full-stack engineer passionate about fintech products.",
  })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsNumber()
  yearsOfExperience?: number;

  @ApiPropertyOptional({
    enum: EmploymentType,
    example: EmploymentType.FULL_TIME,
  })
  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @ApiPropertyOptional({
    enum: WorkPreference,
    example: WorkPreference.REMOTE,
  })
  @IsOptional()
  @IsEnum(WorkPreference)
  workPreference?: WorkPreference;

  @ApiPropertyOptional({ example: ["TypeScript", "Node.js", "React"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];

  @ApiPropertyOptional({
    description: "Minimum salary expectation",
    example: 200000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  salaryMin?: number;

  @ApiPropertyOptional({
    description: "Maximum salary expectation",
    example: 500000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  salaryMax?: number;

  @ApiPropertyOptional({
    description: "Currency for salary expectations",
    example: "NGN",
    maxLength: 5,
  })
  @IsOptional()
  @IsString()
  @MaxLength(5)
  salaryCurrency?: string;

  @ApiPropertyOptional({
    description: "Date available from (YYYY-MM-DD)",
    example: "2026-10-01",
  })
  @IsOptional()
  @IsString()
  availabilityDate?: string;

  @ApiPropertyOptional({
    description: "Whether the talent is open to work",
    default: true,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  openToWork?: boolean;

  @ApiPropertyOptional({ example: "https://resume.example.com" })
  @IsOptional()
  @IsString()
  resumeUrl?: string;

  @ApiPropertyOptional({ example: "https://portfolio.example.com" })
  @IsOptional()
  @IsString()
  portfolioUrl?: string;

  @ApiPropertyOptional({ example: "https://linkedin.com/in/johndoe" })
  @IsOptional()
  @IsString()
  linkedinUrl?: string;

  @ApiPropertyOptional({ example: "https://avatar.example.com/me.jpg" })
  @IsOptional()
  @IsString()
  avatarUrl?: string;
}
