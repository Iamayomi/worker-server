import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from "class-validator";

export class AddWorkExperienceDto {
  @ApiProperty({ example: "Acme Corp" })
  @IsString()
  @IsNotEmpty()
  companyName!: string;

  @ApiProperty({ example: "Senior Backend Engineer" })
  @IsString()
  @IsNotEmpty()
  role!: string;

  @ApiPropertyOptional({ example: "Built and scaled the payments platform." })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: "2021-03-01" })
  @IsDateString()
  startDate!: string;

  @ApiPropertyOptional({ example: "2024-06-30" })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;
}

export class UpdateWorkExperienceDto extends PartialType(AddWorkExperienceDto) {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class WorkExperienceIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class AdminAddWorkExperienceDto extends AddWorkExperienceDto {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}

export class AdminUpdateWorkExperienceDto extends PartialType(
  AddWorkExperienceDto,
) {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}

export class AdminDeleteWorkExperienceDto {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}
