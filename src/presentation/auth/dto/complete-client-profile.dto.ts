import { IsString, IsOptional, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CompleteClientProfileDto {
  @ApiProperty({ example: "Acme Corp", maxLength: 200 })
  @IsString()
  @MaxLength(200)
  companyName!: string;

  @ApiProperty({ example: "Technology", maxLength: 100 })
  @IsString()
  @MaxLength(100)
  industry!: string;

  @ApiProperty({ example: "50-100", maxLength: 20 })
  @IsString()
  @MaxLength(20)
  companySize!: string;

  @ApiPropertyOptional({ example: "https://acme.com" })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: "A leading tech company..." })
  @IsOptional()
  @IsString()
  companyDescription?: string;

  @ApiPropertyOptional({ example: "https://acme.com/logo.png" })
  @IsOptional()
  @IsString()
  logoUrl?: string;
}
