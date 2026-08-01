import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsBoolean,
  MaxLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { AccountType } from "@/common";

export class GoogleAuthDto {
  @ApiProperty({
    description:
      "Google ID token obtained from Google Sign-In client-side flow",
    example: "eyJhbGciOiJSUzI1NiIs...",
  })
  @IsString()
  @IsNotEmpty()
  id_token!: string;

  @ApiPropertyOptional({
    description:
      "Account type to create when this is a new user. Only talent and client are accepted.",
    enum: [AccountType.TALENT, AccountType.CLIENT],
    example: AccountType.CLIENT,
  })
  @IsOptional()
  @IsEnum([AccountType.TALENT, AccountType.CLIENT])
  account_type?: AccountType;

  @ApiPropertyOptional({
    description:
      "Whether the user accepted the Terms & Conditions and Privacy Policy",
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  terms_accepted?: boolean;

  @ApiPropertyOptional({
    description: "Referral code from a friend's invite link",
    example: "AB12CD34",
    maxLength: 12,
  })
  @IsOptional()
  @IsString()
  @MaxLength(12)
  referral_code?: string;
}
