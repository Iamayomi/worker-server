import {
  IsEmail,
  IsString,
  IsOptional,
  IsEnum,
  MinLength,
  MaxLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PartnerType } from "@/common";

export class RegisterPartnerDto {
  @ApiProperty({ example: "partner@org.com" })
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: "Tech Partners Inc", maxLength: 200 })
  @IsString()
  @MaxLength(200)
  organizationName!: string;

  @ApiProperty({ example: "John", maxLength: 100 })
  @IsString()
  @MaxLength(100)
  contactFirstName!: string;

  @ApiProperty({ example: "Doe", maxLength: 100 })
  @IsString()
  @MaxLength(100)
  contactLastName!: string;

  @ApiPropertyOptional({ example: "+2348012345678", maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: "Nigeria", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ example: PartnerType.RECRUITMENT, enum: PartnerType, maxLength: 50 })
  @IsOptional()
  @IsEnum(PartnerType)
  partnerType?: PartnerType;

  @ApiPropertyOptional({ example: "https://techpartners.com" })
  @IsOptional()
  @IsString()
  website?: string;
}
