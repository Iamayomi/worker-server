import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class RegisterClientDto {
  @ApiProperty({ example: "client@company.com" })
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
  contactFirstName!: string;

  @ApiProperty({ example: "Doe", maxLength: 100 })
  @IsString()
  @MaxLength(100)
  contactLastName!: string;

  @ApiProperty({ example: "+2348012345678", maxLength: 20 })
  @IsString()
  @MaxLength(20)
  phone!: string;

  @ApiProperty({ example: "Nigeria", maxLength: 100 })
  @IsString()
  @MaxLength(100)
  country!: string;
}
