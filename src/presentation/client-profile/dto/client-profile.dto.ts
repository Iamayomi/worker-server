import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { VerificationStatus } from "@/common";

export class ReviewClientVerificationDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({
    enum: VerificationStatus,
    description:
      "New verification status. Only 'verified' or 'rejected' can be set by an admin.",
    example: VerificationStatus.VERIFIED,
  })
  @IsEnum(VerificationStatus)
  @IsIn([VerificationStatus.VERIFIED, VerificationStatus.REJECTED])
  decision!: VerificationStatus;
}

export class UpdateClientProfileDto {
  @ApiPropertyOptional({ example: "NovaTech Solutions", maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  companyName?: string;

  @ApiPropertyOptional({ example: "Fintech", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  industry?: string;

  @ApiPropertyOptional({ example: "51-200", maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  companySize?: string;

  @ApiPropertyOptional({ example: "https://novatech.example.com" })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: "United States", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({
    example: "We build modern payment infrastructure.",
  })
  @IsOptional()
  @IsString()
  companyDescription?: string;

  @ApiPropertyOptional({ example: "https://logo.example.com/logo.png" })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional({ example: "Sarah", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  contactFirstName?: string;

  @ApiPropertyOptional({ example: "Chen", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  contactLastName?: string;

  @ApiPropertyOptional({ example: "+14155550123", maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;
}
