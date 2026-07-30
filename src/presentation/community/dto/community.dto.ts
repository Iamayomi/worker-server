import { IsString, IsBoolean, IsOptional, IsUUID, IsNotEmpty, Min, Max } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateCommunityDto {
  @ApiProperty() @IsString() @IsNotEmpty() name: string;
  @ApiPropertyOptional() @IsString() @IsOptional() description?: string;
  @ApiPropertyOptional() @IsString() @IsOptional() coverImage?: string;
  @ApiPropertyOptional({ default: true }) @IsBoolean() @IsOptional() isPublic?: boolean;
}

export class UpdateCommunityDto {
  @ApiPropertyOptional() @IsString() @IsOptional() name?: string;
  @ApiPropertyOptional() @IsString() @IsOptional() description?: string;
  @ApiPropertyOptional() @IsString() @IsOptional() coverImage?: string;
  @ApiPropertyOptional() @IsBoolean() @IsOptional() isPublic?: boolean;
}

export class CreatePostDto {
  @ApiProperty() @IsString() @IsNotEmpty() title: string;
  @ApiProperty() @IsString() @IsNotEmpty() content: string;
  @ApiPropertyOptional() mediaUrls?: string[];
}

export class UpdatePostDto {
  @ApiPropertyOptional() @IsString() @IsOptional() title?: string;
  @ApiPropertyOptional() @IsString() @IsOptional() content?: string;
  @ApiPropertyOptional() mediaUrls?: string[];
}

export class CreateCommentDto {
  @ApiProperty() @IsString() @IsNotEmpty() content: string;
}

export class UpdateCommentDto {
  @ApiProperty() @IsString() @IsNotEmpty() content: string;
}

export class CommunityIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class PostIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  postId!: string;
}

export class CommentIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  commentId!: string;
}

export class CommunityIdParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  communityId!: string;
}

export class PostIdParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  postId!: string;
}

export class ListPostsQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListCommentsQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class FeedQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Min(1)
  @Max(100)
  limit?: number;
}
