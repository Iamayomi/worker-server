import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  Max,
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

export class SearchTalentProfilesQueryDto {
  @ApiPropertyOptional({ description: "Search keyword", example: "engineer" })
  @IsOptional()
  @IsString()
  query?: string;

  @ApiPropertyOptional({
    description: "Filter by skills",
    example: ["TypeScript", "React"],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];

  @ApiPropertyOptional({ description: "Filter by country", example: "Nigeria" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ enum: EmploymentType })
  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @ApiPropertyOptional({ enum: WorkPreference })
  @IsOptional()
  @IsEnum(WorkPreference)
  workPreference?: WorkPreference;

  @ApiPropertyOptional({
    description: "Minimum years of experience",
    example: 3,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minYearsExperience?: number;

  @ApiPropertyOptional({
    description: "Maximum years of experience",
    example: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxYearsExperience?: number;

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
