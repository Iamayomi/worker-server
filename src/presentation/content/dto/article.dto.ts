import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  IsNotEmpty,
  IsUUID,
  IsNumber,
  Min,
  Max,
  MaxLength,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ContentStatus } from "@/common";

export class CreateArticleDto {
  @ApiProperty({ example: "How to land your first remote job" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ example: "how-to-land-your-first-remote-job" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  slug?: string;

  @ApiPropertyOptional({
    example: "A practical guide for developers new to remote work.",
  })
  @IsOptional()
  @IsString()
  excerpt?: string;

  @ApiProperty({
    example: "## Introduction\n\nRemote work is growing fast...",
  })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({
    example: "https://cdn.example.com/cover.jpg",
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverImage?: string;

  @ApiPropertyOptional({ example: "Job search guide" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ example: ["remote", "interview", "resume"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ enum: ContentStatus, example: ContentStatus.DRAFT })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class UpdateArticleDto {
  @ApiPropertyOptional({ example: "How to land your first remote job" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ example: "how-to-land-your-first-remote-job" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  slug?: string;

  @ApiPropertyOptional({
    example: "A practical guide for developers new to remote work.",
  })
  @IsOptional()
  @IsString()
  excerpt?: string;

  @ApiPropertyOptional({
    example: "## Introduction\n\nRemote work is growing fast...",
  })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ example: "https://cdn.example.com/cover.jpg" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverImage?: string;

  @ApiPropertyOptional({ example: "Job search guide" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ example: ["remote", "interview"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ enum: ContentStatus })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class ListArticlesQueryDto {
  @ApiPropertyOptional({ description: "Search keyword", example: "remote" })
  @IsOptional()
  @IsString()
  query?: string;

  @ApiPropertyOptional({ description: "Article category", example: "Blog" })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: "Tag filter", example: "interview" })
  @IsOptional()
  @IsString()
  tag?: string;

  @ApiPropertyOptional({ enum: ContentStatus })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @ApiPropertyOptional({
    description: "Sort order",
    enum: ["newest", "oldest"],
    example: "newest",
  })
  @IsOptional()
  @IsString()
  sort?: "newest" | "oldest";

  @ApiPropertyOptional({
    description: "Page number",
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: "Items per page",
    example: 12,
    minimum: 1,
    maximum: 100,
    default: 12,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 12;
}

export class ArticleSlugParamsDto {
  @ApiProperty({ example: "how-to-land-your-first-remote-job" })
  @IsString()
  @IsNotEmpty()
  slug!: string;
}

export class ArticleIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}
