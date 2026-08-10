import {
  IsString,
  IsOptional,
  IsNotEmpty,
  IsUUID,
  IsNumber,
  Min,
  Max,
  MaxLength,
  IsArray,
  IsUrl,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateCommunityPostDto {
  @ApiProperty({ example: "Excited to announce our first meetup!" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  content!: string;

  @ApiPropertyOptional({
    example: ["https://cdn.example.com/image1.jpg"],
  })
  @IsOptional()
  @IsArray()
  @IsUrl({}, { each: true })
  mediaUrls?: string[];
}

export class UpdateCommunityPostDto {
  @ApiPropertyOptional({ example: "Excited to announce our first meetup!" })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  content?: string;

  @ApiPropertyOptional({
    example: ["https://cdn.example.com/image1.jpg"],
  })
  @IsOptional()
  @IsArray()
  @IsUrl({}, { each: true })
  mediaUrls?: string[];
}

export class CommunityPostParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  communityId!: string;

  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  postId!: string;
}

export class ListPostsQueryDto {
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

  @ApiPropertyOptional({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsOptional()
  @IsUUID()
  authorId?: string;
}
