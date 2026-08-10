import {
  IsString,
  IsOptional,
  IsNotEmpty,
  IsUUID,
  IsNumber,
  Min,
  Max,
  MaxLength,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateCommentDto {
  @ApiProperty({ example: "This is great, count me in!" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string;
}

export class CommentParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  communityId!: string;

  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  postId!: string;

  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  commentId!: string;
}

export class ListCommentsQueryDto {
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
}
