import { Type } from "class-transformer";
import {
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateConversationDto {
  @ApiPropertyOptional({
    description: "Target user IDs",
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUUID("4", { each: true })
  participantIds?: string[];

  @ApiPropertyOptional({
    description: "Target user emails",
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsEmail({}, { each: true })
  participantEmails?: string[];

  @ApiPropertyOptional({
    description: "Optional job to scope the conversation",
  })
  @IsOptional()
  @IsUUID()
  jobId?: string;
}

export class ConversationIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class ListConversationsQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class ListMessagesQueryDto {
  @ApiPropertyOptional({
    description: "Cursor: returns messages created before the given message ID",
  })
  @IsOptional()
  @IsUUID()
  beforeId?: string;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class SendMessageDto {
  @ApiPropertyOptional({ description: "Message body" })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  body?: string;

  @ApiPropertyOptional({ description: "Attachment URL" })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  attachmentUrl?: string;

  @ApiPropertyOptional({ description: "Attachment file name" })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  attachmentName?: string;

  @ApiPropertyOptional({ description: "Attachment file size in bytes" })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  attachmentSize?: number;

  @ApiPropertyOptional({ description: "Attachment MIME type" })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  attachmentType?: string;
}

export class SearchPeopleQueryDto {
  @ApiProperty({ description: "Search term matching name, company or email" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  q: string;
}
