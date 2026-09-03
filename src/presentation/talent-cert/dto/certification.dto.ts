import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from "class-validator";

export class AddCertificationDto {
  @ApiProperty({ example: "AWS Certified Solutions Architect" })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: "Amazon Web Services" })
  @IsString()
  @IsNotEmpty()
  issuer!: string;

  @ApiProperty({ example: "2021-05-15" })
  @IsDateString()
  issueDate!: string;

  @ApiPropertyOptional({ example: "2024-05-15" })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiPropertyOptional({ example: "https://credly.com/badges/123" })
  @IsOptional()
  @IsString()
  credentialUrl?: string;

  @ApiPropertyOptional({ example: "AWS-CSA-12345" })
  @IsOptional()
  @IsString()
  credentialId?: string;

  @ApiPropertyOptional({
    example: "Architecting secure and scalable solutions.",
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateCertificationDto extends PartialType(AddCertificationDto) {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class CertificationIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class AdminAddCertificationDto extends AddCertificationDto {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}

export class AdminUpdateCertificationDto extends PartialType(
  AddCertificationDto,
) {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}

export class AdminDeleteCertificationDto {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    description: "Talent profile ID the entry belongs to",
  })
  @IsUUID()
  @IsNotEmpty()
  talentProfileId!: string;
}
