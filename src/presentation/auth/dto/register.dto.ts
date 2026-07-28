import {
  IsEmail,
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class RegisterDto {
  @ApiProperty({
    description: "User email address",
    example: "user@example.com",
    format: "email",
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: "User password (min 8, max 128 characters)",
    example: "Password123!",
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({
    description: "User's full name",
    example: "John Doe",
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  full_name?: string;

  @ApiPropertyOptional({
    description: "Unique username (letters, numbers, underscores, hyphens)",
    example: "johndoe",
    minLength: 3,
    maxLength: 50,
    pattern: "^[a-zA-Z0-9_-]+$",
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message:
      "Username must contain only letters, numbers, underscores, and hyphens",
  })
  username?: string;

  @ApiPropertyOptional({
    description: "Phone number with country code",
    example: "+2348012345678",
    maxLength: 20,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;
}
