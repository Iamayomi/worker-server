import { IsEnum, IsOptional, IsNumber, Min, Max } from "class-validator";
import { Type } from "class-transformer";
import { ApiPropertyOptional } from "@nestjs/swagger";

export type FeedTypeQuery = "posts" | "events" | "all";
export type FeedSortQuery = "latest" | "trending";

export class FeedQueryDto {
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

  @ApiPropertyOptional({ enum: ["posts", "events", "all"], default: "all" })
  @IsOptional()
  @IsEnum(["posts", "events", "all"])
  type?: FeedTypeQuery;

  @ApiPropertyOptional({ enum: ["latest", "trending"], default: "latest" })
  @IsOptional()
  @IsEnum(["latest", "trending"])
  sort?: FeedSortQuery;
}
