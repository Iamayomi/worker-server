import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class VerifyEmailDto {
  @ApiProperty({
    description: "OTP reference returned from register endpoint",
    example: "otp_email_verification_xyz789",
  })
  @IsString()
  reference!: string;

  @ApiProperty({
    description: "6-digit OTP code received via email",
    example: "123456",
    minLength: 6,
    maxLength: 6,
  })
  @IsString()
  @MinLength(6)
  @MaxLength(6)
  otp!: string;

  @ApiProperty({
    description: "Email address to verify",
    example: "user@example.com",
    format: "email",
  })
  @IsEmail()
  email!: string;
}
