import { IsString, IsOptional, IsDateString, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateCertificationDto {
  @ApiProperty({ example: "AWS Solutions Architect" })
  @IsString()
  @MaxLength(255)
  name!: string;

  @ApiProperty({ example: "Amazon Web Services" })
  @IsString()
  @MaxLength(255)
  issuer!: string;

  @ApiProperty({ example: "2023-06-15" })
  @IsDateString()
  issueDate!: string;

  @ApiPropertyOptional({ example: "2026-06-15" })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiPropertyOptional({ example: "https://credential.example.com/abc123" })
  @IsOptional()
  @IsString()
  credentialUrl?: string;

  @ApiPropertyOptional({ example: "ABC123" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialId?: string;

  @ApiPropertyOptional({ example: "Cloud architecture certification" })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateCertificationDto {
  @ApiPropertyOptional({ example: "AWS Solutions Architect" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ example: "Amazon Web Services" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  issuer?: string;

  @ApiPropertyOptional({ example: "2023-06-15" })
  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @ApiPropertyOptional({ example: "2026-06-15" })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiPropertyOptional({ example: "https://credential.example.com/abc123" })
  @IsOptional()
  @IsString()
  credentialUrl?: string;

  @ApiPropertyOptional({ example: "ABC123" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialId?: string;

  @ApiPropertyOptional({ example: "Cloud architecture certification" })
  @IsOptional()
  @IsString()
  description?: string;
}
