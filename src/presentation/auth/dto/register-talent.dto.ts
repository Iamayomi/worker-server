import {
  IsBoolean,
  IsEmail,
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  Equals,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { CompleteTalentProfileDto } from "./complete-talent-profile.dto";

export class RegisterTalentDto extends CompleteTalentProfileDto {
  @ApiProperty({ example: "talent@example.com" })
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: "John", maxLength: 100 })
  @IsString()
  @MaxLength(100)
  firstName!: string;

  @ApiProperty({ example: "Doe", maxLength: 100 })
  @IsString()
  @MaxLength(100)
  lastName!: string;

  @ApiProperty({ example: "Nigeria", maxLength: 100 })
  @IsString()
  @MaxLength(100)
  country!: string;

  @ApiPropertyOptional({ example: "+2348012345678", maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiProperty({
    description: "User must accept the Terms & Conditions and Privacy Policy",
    example: true,
  })
  @IsBoolean()
  @Equals(true, {
    message: "You must accept the Terms & Conditions and Privacy Policy",
  })
  termsAccepted!: boolean;

  @ApiPropertyOptional({
    description: "Referral code from a friend's invite link",
    example: "AB12CD34",
    maxLength: 12,
  })
  @IsOptional()
  @IsString()
  @MaxLength(12)
  referralCode?: string;

  @ApiPropertyOptional({
    description:
      "Google ID token when registering via Google. Email is treated as verified when it matches the token.",
    example: "eyJhbGciOi...(Google ID token)",
  })
  @IsOptional()
  @IsString()
  googleIdToken?: string;
}
