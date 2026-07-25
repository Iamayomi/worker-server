import {
  IsEmail,
  IsString,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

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
}
