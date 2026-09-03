import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateJobAlertDto {
  @ApiPropertyOptional({
    description: "Role keywords you're looking for (e.g. Backend Developer)",
    example: "Backend Developer",
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  role?: string;

  @ApiPropertyOptional({
    description: "Preferred location (e.g. Remote, Lagos)",
    example: "Remote",
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;

  @ApiPropertyOptional({
    description: "Preferred country",
    example: "Nigeria",
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({
    description: "Minimum salary you expect",
    example: 300000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  salaryMin?: number;

  @ApiPropertyOptional({
    description: "Salary currency (ISO code)",
    example: "NGN",
    maxLength: 10,
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiPropertyOptional({
    description: "Skills the job should match (any overlap counts)",
    example: ["Node.js", "PostgreSQL"],
    type: [String],
    default: [],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  skills?: string[] = [];

  @ApiPropertyOptional({
    description: "Whether the alert is active from creation",
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean = true;
}

export class UpdateJobAlertDto extends CreateJobAlertDto {}

export class JobAlertIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsString()
  @MaxLength(64)
  id!: string;
}
