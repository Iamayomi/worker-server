import { IsBoolean, IsEmail, IsOptional, IsString } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class LoginDto {
  @ApiProperty({
    description: "Registered email address",
    example: "user@example.com",
    format: "email",
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: "Account password",
    example: "Password123!",
  })
  @IsString()
  password!: string;

  @ApiPropertyOptional({
    description:
      "Keep the session alive for 30 days. When false, the session expires after 7 days and tokens are not persisted across browser restarts.",
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}
