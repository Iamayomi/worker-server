import { IsString, IsOptional, IsBoolean, IsDateString, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateWorkExperienceDto {
  @ApiProperty({ example: "Acme Corp" })
  @IsString()
  @MaxLength(255)
  companyName!: string;

  @ApiProperty({ example: "Backend Engineer" })
  @IsString()
  @MaxLength(255)
  role!: string;

  @ApiPropertyOptional({ example: "Built scalable APIs..." })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: "2020-01-01" })
  @IsDateString()
  startDate!: string;

  @ApiPropertyOptional({ example: "2023-12-31" })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  isCurrent!: boolean;
}

export class UpdateWorkExperienceDto {
  @ApiPropertyOptional({ example: "Acme Corp" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  companyName?: string;

  @ApiPropertyOptional({ example: "Backend Engineer" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  role?: string;

  @ApiPropertyOptional({ example: "Built scalable APIs..." })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: "2020-01-01" })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: "2023-12-31" })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;
}
