import {
  IsString,
  IsOptional,
  MaxLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CompleteClientProfileDto {
  @ApiProperty({ example: "Acme Corp", maxLength: 200 })
  @IsString()
  @MaxLength(200)
  companyName!: string;

  @ApiPropertyOptional({ example: "Technology", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  industry?: string;

  @ApiPropertyOptional({ example: "50-100", maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  companySize?: string;

  @ApiPropertyOptional({ example: "https://acme.com" })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: "A leading tech company..." })
  @IsOptional()
  @IsString()
  companyDescription?: string;
}
