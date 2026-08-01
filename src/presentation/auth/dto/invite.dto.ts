import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  Equals,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { AccountType, UserRole } from "@/common";

export class InviteUserDto {
  @ApiProperty({
    description: "Email address to invite",
    example: "recruiter@company.com",
    format: "email",
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: "Account type for the invited user",
    enum: AccountType,
    example: AccountType.CLIENT,
  })
  @IsEnum(AccountType)
  account_type!: AccountType;

  @ApiProperty({
    description: "Roles to assign to the invited user",
    enum: UserRole,
    isArray: true,
    example: [UserRole.CLIENT_RECRUITER],
  })
  @IsArray()
  @IsEnum(UserRole, { each: true })
  roles!: UserRole[];
}

export class AcceptInviteDto {
  @ApiProperty({
    description: "Invitation token from email",
    example: "otp_invitation_...",
  })
  @IsString()
  token!: string;

  @ApiProperty({
    description: "Email address (must match invitation)",
    example: "recruiter@company.com",
    format: "email",
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: "Password (min 8, max 128 characters)",
    example: "Password123!",
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({
    description: "First name",
    example: "John",
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  first_name?: string;

  @ApiPropertyOptional({
    description: "Last name",
    example: "Doe",
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  last_name?: string;

  @ApiPropertyOptional({
    description: "Phone number with country code",
    example: "+2348012345678",
    maxLength: 20,
  })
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
}
