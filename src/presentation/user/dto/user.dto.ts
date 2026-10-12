import {
  IsString,
  IsOptional,
  IsEmail,
  IsUUID,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  IsIn,
  IsEnum,
  IsArray,
  IsBoolean,
  IsDateString,
  MaxLength,
} from "class-validator";
import { Type, Transform } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { AccountType, UserRole, UserStatus } from "@/common";

export class GetUserDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class GetUserByEmailDto {
  @ApiProperty({ example: "user@example.com" })
  @IsEmail()
  @IsNotEmpty()
  email!: string;
}

export class GetCurrentUserDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;
}

export class ActivateUserDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;
}

export class SuspendUserBodyDto {
  @ApiPropertyOptional({ example: "Violation of terms of service" })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateUserAdminDto {
  @ApiPropertyOptional({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional({ example: "user@example.com" })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ enum: AccountType })
  @IsOptional()
  @IsEnum(AccountType)
  accountType?: AccountType;

  @ApiPropertyOptional({
    enum: UserRole,
    isArray: true,
    example: [UserRole.USER, UserRole.TALENT],
  })
  @IsOptional()
  @IsArray()
  @IsEnum(UserRole, { each: true })
  roles?: UserRole[];

  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  emailVerified?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  phoneVerified?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  tempPassword?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  termsAccepted?: boolean;

  @ApiPropertyOptional({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  invitedBy?: string;

  @ApiPropertyOptional({ example: "2026-01-01T09:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  invitedAt?: string;

  @ApiPropertyOptional({ example: "2026-01-01T09:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  lastLoginAt?: string;

  @ApiPropertyOptional({ example: "WKR4F8K2" })
  @IsOptional()
  @IsString()
  @MaxLength(12)
  referralCode?: string;
}

export class ListInviteesDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListInviteesQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListAllInvitesQueryDto {
  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiPropertyOptional({ enum: AccountType })
  @IsOptional()
  @IsEnum(AccountType)
  accountType?: AccountType;

  @ApiPropertyOptional({ example: "admin@wokka.com" })
  @IsOptional()
  @IsEmail()
  invitedByEmail?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class InviteTeamMemberDto {
  @ApiProperty({ example: "recruiter@company.com", format: "email" })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.CLIENT_RECRUITER })
  @IsEnum(UserRole)
  role!: UserRole;
}

export class AddUserDto {
  @ApiProperty({ example: "newuser@example.com", format: "email" })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ enum: AccountType, example: AccountType.CLIENT })
  @IsEnum(AccountType)
  accountType!: AccountType;

  @ApiProperty({
    enum: UserRole,
    isArray: true,
    example: [UserRole.CLIENT_RECRUITER],
  })
  @IsArray()
  @IsEnum(UserRole, { each: true })
  roles!: UserRole[];
}

export class ListUsersQueryDto {
  @ApiPropertyOptional({ example: "user@example.com" })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiPropertyOptional({ enum: AccountType })
  @IsOptional()
  @IsEnum(AccountType)
  accountType?: AccountType;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    default: false,
    description: "Include soft-deleted users in the results",
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === "string") return value.toLowerCase() === "true";
    return Boolean(value);
  })
  includeDeleted?: boolean = false;
}

export class DeleteUserQueryDto {
  @ApiPropertyOptional({
    default: false,
    description:
      "Permanently remove the user (hard delete). Defaults to a recoverable soft delete.",
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === "string") return value.toLowerCase() === "true";
    return Boolean(value);
  })
  permanent?: boolean = false;
}

export class AdminDashboardQueryDto {
  @ApiPropertyOptional({ enum: [7, 14, 30], default: 14 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsIn([7, 14, 30])
  days?: number;

  @ApiPropertyOptional({ enum: AccountType })
  @IsOptional()
  @IsEnum(AccountType)
  accountType?: AccountType;
}
