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
  IsDateString,
  IsBoolean,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  CommunityEventType,
  CommunityEventStatus,
  EventRsvpStatus,
} from "@/common";

export class CreateCommunityEventDto {
  @ApiProperty({ example: "Monthly Networking Night" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ example: "Come hang out and meet fellow devs." })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({ enum: CommunityEventType })
  @IsEnum(CommunityEventType)
  eventType!: CommunityEventType;

  @ApiPropertyOptional({ example: "Nairobi, Kenya" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  location?: string;

  @ApiPropertyOptional({ example: "https://meet.google.com/abc-defg-hij" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  meetLink?: string;

  @ApiProperty({ example: "2026-09-01T18:00:00.000Z" })
  @IsDateString()
  startsAt!: string;

  @ApiPropertyOptional({ example: "2026-09-01T20:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  endsAt?: string;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  maxAttendees?: number;
}

export class UpdateCommunityEventDto {
  @ApiPropertyOptional({ example: "Monthly Networking Night" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ example: "Come hang out and meet fellow devs." })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ enum: CommunityEventType })
  @IsOptional()
  @IsEnum(CommunityEventType)
  eventType?: CommunityEventType;

  @ApiPropertyOptional({ example: "Nairobi, Kenya" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  location?: string;

  @ApiPropertyOptional({ example: "https://meet.google.com/abc-defg-hij" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  meetLink?: string;

  @ApiPropertyOptional({ example: "2026-09-01T18:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  startsAt?: string;

  @ApiPropertyOptional({ example: "2026-09-01T20:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  endsAt?: string;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  maxAttendees?: number;
}

export class CommunityEventParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  communityId!: string;

  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  eventId!: string;
}

export class ListEventsQueryDto {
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

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  upcoming?: boolean;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  past?: boolean;

  @ApiPropertyOptional({ enum: CommunityEventStatus })
  @IsOptional()
  @IsEnum(CommunityEventStatus)
  status?: CommunityEventStatus;
}

export class EventIdParamsDto {
  @ApiProperty({ example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" })
  @IsUUID()
  eventId!: string;
}

export class RsvpDto {
  @ApiProperty({ enum: EventRsvpStatus })
  @IsEnum(EventRsvpStatus)
  response!: EventRsvpStatus;
}

export class ListRsvpsQueryDto {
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

  @ApiPropertyOptional({ enum: EventRsvpStatus })
  @IsOptional()
  @IsEnum(EventRsvpStatus)
  response?: EventRsvpStatus;
}
