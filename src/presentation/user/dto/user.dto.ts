import { IsString, IsOptional, IsEmail, MinLength, MaxLength } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateUserDto {
  @ApiPropertyOptional({ example: "john.doe@example.com" })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: "newpassword123" })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(255)
  password_hash?: string;
}
