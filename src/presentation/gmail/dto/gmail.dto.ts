import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class ListGmailMessagesQueryDto {
  @ApiPropertyOptional({ example: "from:jane@example.com" })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({
    description: "Alias for q (web client sends query)",
  })
  @IsOptional()
  @IsString()
  query?: string;

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  @Max(500)
  @IsInt()
  maxResults?: number;

  @ApiPropertyOptional({ description: "Pagination token for the next page" })
  @IsOptional()
  @IsString()
  pageToken?: string;

  @ApiPropertyOptional({
    example: ["INBOX"],
    type: [String],
    description: "Gmail label IDs (single or comma-separated)",
  })
  @IsOptional()
  @Transform(({ value }: { value: string | string[] | undefined }) =>
    Array.isArray(value)
      ? value.flatMap(v => v.split(","))
      : typeof value === "string"
        ? value.split(",")
        : undefined,
  )
  @IsArray()
  @IsString({ each: true })
  labelIds?: string[];
}

export class SendGmailMessageDto {
  @ApiProperty({ example: "jane@example.com" })
  @IsString()
  @IsNotEmpty()
  to!: string;

  @ApiProperty({ example: "Re: Interview follow-up" })
  @IsString()
  @IsNotEmpty()
  subject!: string;

  @ApiProperty({ example: "Thanks for your time..." })
  @IsString()
  @IsNotEmpty()
  body!: string;

  @ApiPropertyOptional({ example: "cc@example.com" })
  @IsOptional()
  @IsString()
  cc?: string;

  @ApiPropertyOptional({ example: "bcc@example.com" })
  @IsOptional()
  @IsString()
  bcc?: string;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  html?: boolean;

  @ApiPropertyOptional({ description: "Thread to send the reply into" })
  @IsOptional()
  @IsString()
  threadId?: string;

  @ApiPropertyOptional({ description: "Message-ID being replied to" })
  @IsOptional()
  @IsString()
  inReplyTo?: string;

  @ApiPropertyOptional({ description: "Space separated Message-ID chain" })
  @IsOptional()
  @IsString()
  references?: string;
}

export class ModifyGmailMessageDto {
  @ApiPropertyOptional({
    example: ["STARRED"],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  addLabelIds?: string[];

  @ApiPropertyOptional({
    example: ["UNREAD", "INBOX"],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  removeLabelIds?: string[];
}
