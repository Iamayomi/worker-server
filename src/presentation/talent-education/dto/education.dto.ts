import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from "class-validator";

export class AddEducationDto {
  @ApiProperty({ example: "University of Lagos" })
  @IsString()
  @IsNotEmpty()
  institution!: string;

  @ApiProperty({ example: "B.Sc." })
  @IsString()
  @IsNotEmpty()
  degree!: string;

  @ApiPropertyOptional({ example: "Computer Science" })
  @IsOptional()
  @IsString()
  fieldOfStudy?: string;

  @ApiProperty({ example: "2015-09-01" })
  @IsDateString()
  startDate!: string;

  @ApiPropertyOptional({ example: "2019-06-30" })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;

  @ApiPropertyOptional({ example: "First Class Honours" })
  @IsOptional()
  @IsString()
  grade?: string;

  @ApiPropertyOptional({ example: "Focused on distributed systems." })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateEducationDto extends PartialType(AddEducationDto) {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class EducationIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class AdminAddEducationDto extends AddEducationDto {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}

export class AdminUpdateEducationDto extends PartialType(AddEducationDto) {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}

export class AdminDeleteEducationDto {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}
