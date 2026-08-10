import {
  IsString,
  IsOptional,
  IsEnum,
  IsNotEmpty,
  IsUUID,
  IsNumber,
  Min,
  Max,
  MaxLength,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  CommunityVisibility,
  CommunityPostPolicy,
  CommunityStatus,
  CommunityRole,
} from "@/common";

export class CreateCommunityDto {
  @ApiProperty({ example: "Remote Developers Africa" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({
    example: "A community for remote developers across Africa.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ example: "https://cdn.example.com/cover.jpg" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverImage?: string;

  @ApiPropertyOptional({ enum: CommunityVisibility })
  @IsOptional()
  @IsEnum(CommunityVisibility)
  visibility?: CommunityVisibility;

  @ApiPropertyOptional({ enum: CommunityPostPolicy })
  @IsOptional()
  @IsEnum(CommunityPostPolicy)
  postPolicy?: CommunityPostPolicy;
}

export class UpdateCommunityDto {
  @ApiPropertyOptional({ example: "Remote Developers Africa" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({
    example: "A community for remote developers across Africa.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ example: "https://cdn.example.com/cover.jpg" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverImage?: string;

  @ApiPropertyOptional({ enum: CommunityVisibility })
  @IsOptional()
  @IsEnum(CommunityVisibility)
  visibility?: CommunityVisibility;

  @ApiPropertyOptional({ enum: CommunityPostPolicy })
  @IsOptional()
  @IsEnum(CommunityPostPolicy)
  postPolicy?: CommunityPostPolicy;
}

export class CommunityIdParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  communityId!: string;
}

export class CommunityIdOnlyParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  id!: string;
}

export class MemberParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  communityId!: string;

  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  userId!: string;
}

export class UpdateMemberRoleDto {
  @ApiProperty({ enum: CommunityRole })
  @IsEnum(CommunityRole)
  role!: CommunityRole;
}

export class ListCommunitiesQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional({ example: "developers" })
  @IsOptional()
  @IsString()
  search?: string;
}

export class ListMembersQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ enum: CommunityRole })
  @IsOptional()
  @IsEnum(CommunityRole)
  role?: CommunityRole;
}

export class CommunityStatusParamsDto {
  @ApiProperty({ enum: CommunityStatus })
  @IsEnum(CommunityStatus)
  status!: CommunityStatus;
}
