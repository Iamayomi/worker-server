import {
  IsString,
  IsNumber,
  IsArray,
  IsOptional,
  IsEnum,
  MaxLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { EmploymentType, WorkPreference } from "@/common";

export class CompleteTalentProfileDto {
  @ApiProperty({ example: "Senior Software Engineer", maxLength: 200 })
  @IsString()
  @MaxLength(200)
  professionalTitle!: string;

  @ApiProperty({ example: 5 })
  @IsNumber()
  yearsOfExperience!: number;

  @ApiProperty({ example: ["TypeScript", "Node.js", "React"] })
  @IsArray()
  @IsString({ each: true })
  skills!: string[];

  @ApiPropertyOptional({ example: "Nigeria", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  stateOfResidence?: string;

  @ApiPropertyOptional({ example: "female", maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  gender?: string;

  @ApiProperty({
    example: EmploymentType.FULL_TIME,
    enum: EmploymentType,
    maxLength: 50,
  })
  @IsEnum(EmploymentType)
  employmentType!: EmploymentType;

  @ApiProperty({
    example: WorkPreference.REMOTE,
    enum: WorkPreference,
    maxLength: 50,
  })
  @IsEnum(WorkPreference)
  workPreference!: WorkPreference;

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
}
