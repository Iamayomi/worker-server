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
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ContentStatus } from "@/common";

export class PageSectionDto {
  @ApiPropertyOptional({ example: "Why choose Worker" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  heading?: string;

  @ApiPropertyOptional({
    example: "We connect vetted talent with world-class teams.",
  })
  @IsOptional()
  @IsString()
  body?: string;

  @ApiPropertyOptional({ example: ["Vetted talent", "Fast matching"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  bullets?: string[];
}

export class CreatePageDto {
  @ApiProperty({ example: "talent" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  slug!: string;

  @ApiProperty({ example: "Find talent" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ example: "Hire the best, faster" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  heroTitle?: string;

  @ApiPropertyOptional({
    example: "Browse vetted professionals and get matched in days.",
  })
  @IsOptional()
  @IsString()
  heroSubtitle?: string;

  @ApiPropertyOptional({ example: "https://cdn.example.com/hero.jpg" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  heroImage?: string;

  @ApiPropertyOptional({ type: [PageSectionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PageSectionDto)
  sections?: PageSectionDto[];

  @ApiPropertyOptional({
    enum: ContentStatus,
    example: ContentStatus.PUBLISHED,
  })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class UpdatePageDto {
  @ApiPropertyOptional({ example: "talent" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  slug?: string;

  @ApiPropertyOptional({ example: "Find talent" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ example: "Hire the best, faster" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  heroTitle?: string;

  @ApiPropertyOptional({
    example: "Browse vetted professionals and get matched in days.",
  })
  @IsOptional()
  @IsString()
  heroSubtitle?: string;

  @ApiPropertyOptional({ example: "https://cdn.example.com/hero.jpg" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  heroImage?: string;

  @ApiPropertyOptional({ type: [PageSectionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PageSectionDto)
  sections?: PageSectionDto[];

  @ApiPropertyOptional({ enum: ContentStatus })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class ListPagesQueryDto {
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
    example: 50,
    minimum: 1,
    maximum: 100,
    default: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 50;
}

export class PageSlugParamsDto {
  @ApiProperty({ example: "talent" })
  @IsString()
  @IsNotEmpty()
  slug!: string;
}

export class PageIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}
