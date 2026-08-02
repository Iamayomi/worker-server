import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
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
