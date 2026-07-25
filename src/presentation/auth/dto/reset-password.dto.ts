import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ResetPasswordDto {
  @ApiProperty({
    description: "OTP reference returned from forgot-password endpoint",
    example: "otp_password_reset_abc123",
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
    description: "Email address used for the password reset request",
    example: "user@example.com",
    format: "email",
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: "New password (min 8, max 128 characters)",
    example: "NewPassword123!",
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  new_password!: string;
}
