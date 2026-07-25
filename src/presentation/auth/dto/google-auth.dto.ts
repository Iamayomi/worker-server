import {
  IsEmail,
  IsString,
  IsOptional,
  IsBoolean,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class GoogleAuthDto {
  @ApiProperty({
    description: "Google user ID (sub claim from ID token)",
    example: "110248495921234567890",
  })
  @IsString()
  sub!: string;

  @ApiProperty({
    description: "Google-verified email address",
    example: "user@gmail.com",
    format: "email",
  })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({
    description: "User's full name from Google profile",
    example: "John Doe",
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: "Google profile picture URL",
    example: "https://lh3.googleusercontent.com/...",
  })
  @IsOptional()
  @IsString()
  picture?: string;

  @ApiPropertyOptional({
    description: "Whether Google has verified the email",
    example: true,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  email_verified?: boolean;
}
