import { IsString, IsOptional, IsEmail, IsEnum, IsNotEmpty } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { UserRole } from "@/common";

export class UpdateClientDto {
  @ApiPropertyOptional({ example: "Acme Ltd" })
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiPropertyOptional({ example: "FinTech" })
  @IsOptional()
  @IsString()
  industry?: string;

  @ApiPropertyOptional({ example: "11-50" })
  @IsOptional()
  @IsString()
  companySize?: string;

  @ApiPropertyOptional({ example: "https://acme.com" })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: "Nigeria" })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ example: "We build fintech products." })
  @IsOptional()
  @IsString()
  companyDescription?: string;

  @ApiPropertyOptional({ example: "https://example.com/logo.png" })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional({ example: "John" })
  @IsOptional()
  @IsString()
  contactFirstName?: string;

  @ApiPropertyOptional({ example: "Doe" })
  @IsOptional()
  @IsString()
  contactLastName?: string;

  @ApiPropertyOptional({ example: "+2348012345678" })
  @IsOptional()
  @IsString()
  phone?: string;
}

export class ClientInviteTeamMemberDto {
  @ApiProperty({ example: "teammate@company.com" })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ enum: [UserRole.CLIENT_RECRUITER, UserRole.CLIENT_ADMIN] })
  @IsEnum(UserRole)
  @IsNotEmpty()
  role!: UserRole;
}
