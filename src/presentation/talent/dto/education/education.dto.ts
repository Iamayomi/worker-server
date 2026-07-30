import { IsString, IsOptional, IsBoolean, IsDateString, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateEducationDto {
  @ApiProperty({ example: "University of Lagos" })
  @IsString()
  @MaxLength(255)
  institution!: string;

  @ApiProperty({ example: "Bachelor of Science" })
  @IsString()
  @MaxLength(255)
  degree!: string;

  @ApiPropertyOptional({ example: "Computer Science" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  fieldOfStudy?: string;

  @ApiProperty({ example: "2016-09-01" })
  @IsDateString()
  startDate!: string;

  @ApiPropertyOptional({ example: "2020-06-30" })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  isCurrent!: boolean;

  @ApiPropertyOptional({ example: "First Class Honours" })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  grade?: string;

  @ApiPropertyOptional({ example: "Relevant coursework in..." })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateEducationDto {
  @ApiPropertyOptional({ example: "University of Lagos" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  institution?: string;

  @ApiPropertyOptional({ example: "Bachelor of Science" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  degree?: string;

  @ApiPropertyOptional({ example: "Computer Science" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  fieldOfStudy?: string;

  @ApiPropertyOptional({ example: "2016-09-01" })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: "2020-06-30" })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;

  @ApiPropertyOptional({ example: "First Class Honours" })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  grade?: string;

  @ApiPropertyOptional({ example: "Relevant coursework in..." })
  @IsOptional()
  @IsString()
  description?: string;
}
