import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  IsNumber,
  Min,
  Max,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { CommunityStatus } from "@/common";

export class AdminListCommunitiesQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ example: "developers" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: CommunityStatus })
  @IsOptional()
  @IsEnum(CommunityStatus)
  status?: CommunityStatus;
}

export class AdminCommunityIdParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  communityId!: string;
}

export class AdminStatusDto {
  @ApiProperty({ enum: CommunityStatus })
  @IsEnum(CommunityStatus)
  status!: CommunityStatus;
}

export class AdminTransferOwnershipDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  newOwnerId!: string;
}

export class AdminBanMemberParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  communityId!: string;

  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  userId!: string;
}

export class AdminPostIdParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  postId!: string;
}

export class AdminCommentIdParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  commentId!: string;
}

export class AdminEventIdParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  eventId!: string;
}
