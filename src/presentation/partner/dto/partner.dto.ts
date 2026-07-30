import {
  IsString,
  IsOptional,
  IsEnum,
  IsEmail,
  IsNotEmpty,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PartnerType, UserRole } from "@/common";

export class UpdatePartnerDto {
  @ApiPropertyOptional({ example: "Google Developer Group" })
  @IsOptional()
  @IsString()
  organizationName?: string;

  @ApiPropertyOptional({ enum: PartnerType })
  @IsOptional()
  @IsEnum(PartnerType)
  partnerType?: PartnerType;

  @ApiPropertyOptional({ example: "https://gdg.community.dev" })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: "Nigeria" })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ example: "A community of developers..." })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: "https://example.com/logo.png" })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional({ example: "Mary" })
  @IsOptional()
  @IsString()
  contactFirstName?: string;

  @ApiPropertyOptional({ example: "James" })
  @IsOptional()
  @IsString()
  contactLastName?: string;

  @ApiPropertyOptional({ example: "+2348012345678" })
  @IsOptional()
  @IsString()
  phone?: string;
}

export class PartnerInviteTeamMemberDto {
  @ApiProperty({ example: "teammate@partner.org" })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ enum: [UserRole.PARTNER_MEMBER, UserRole.PARTNER_ADMIN] })
  @IsEnum(UserRole)
  @IsNotEmpty()
  role!: UserRole;
}
