import {
  IsString,
  IsOptional,
  IsUUID,
  IsNotEmpty,
  IsEnum,
  IsInt,
  IsDateString,
  IsArray,
  IsBoolean,
  Min,
  Max,
  MaxLength,
  ArrayMaxSize,
  IsIn,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  InterviewType,
  InterviewStatus,
  InterviewRecommendation,
  VideoProvider,
} from "@/common";

export class ScheduleInterviewDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  applicationId!: string;

  @ApiProperty({ enum: InterviewType, example: InterviewType.VIDEO_CALL })
  @IsEnum(InterviewType)
  @IsNotEmpty()
  type!: InterviewType;

  @ApiProperty({ example: "2026-08-20T14:00:00.000Z" })
  @IsDateString()
  @IsNotEmpty()
  scheduledAt!: string;

  @ApiProperty({ example: "America/Los_Angeles" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  timezone!: string;

  @ApiProperty({ example: 60, default: 60 })
  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(480)
  durationMinutes!: number;

  @ApiPropertyOptional({ example: "https://meet.google.com/abc-defg-hij" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  meetingLink?: string;

  @ApiPropertyOptional({ example: "Room 5, Innovation Hub" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  location?: string;

  @ApiPropertyOptional({ example: "First round technical screening" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @ApiPropertyOptional({
    type: [String],
    description:
      "Additional talent profile IDs to invite (must have applied to the job)",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID("4", { each: true })
  candidateIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    description: "Client profile IDs (your team) to add as interviewers",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID("4", { each: true })
  interviewerIds?: string[];

  @ApiPropertyOptional({
    example: true,
    description:
      "Create a Google Meet link automatically (video_call only). Requires the client's Google Calendar to be connected.",
  })
  @IsOptional()
  @IsBoolean()
  createMeetLink?: boolean;

  @ApiPropertyOptional({ enum: VideoProvider })
  @IsOptional()
  @IsEnum(VideoProvider)
  videoProvider?: VideoProvider;
}

export class AddInterviewParticipantsDto {
  @ApiPropertyOptional({
    type: [String],
    description:
      "Additional talent profile IDs to invite (must have applied to the job)",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID("4", { each: true })
  candidateIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    description: "Client profile IDs (your team) to add as interviewers",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID("4", { each: true })
  interviewerIds?: string[];

  @ApiPropertyOptional({ example: "Adding a second panelist" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class JoinInterviewDto {
  @ApiPropertyOptional({ example: "Joining as a panelist" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class InterviewParamDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class InterviewNoteDto {
  @ApiPropertyOptional({ example: "Declined due to scheduling conflict" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class RequestRescheduleDto {
  @ApiProperty({ example: "2026-08-22T16:00:00.000Z" })
  @IsDateString()
  @IsNotEmpty()
  proposedAt!: string;

  @ApiPropertyOptional({ example: "Could we move this to Thursday?" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class RescheduleInterviewDto {
  @ApiProperty({ example: "2026-08-22T16:00:00.000Z" })
  @IsDateString()
  @IsNotEmpty()
  scheduledAt!: string;

  @ApiPropertyOptional({ example: "America/New_York" })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @ApiPropertyOptional({ example: "Confirmed new time" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class SubmitFeedbackDto {
  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional({
    example: 4,
    description: "Technical skills rating (1-5)",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  technicalSkills?: number;

  @ApiPropertyOptional({
    example: 5,
    description: "Communication rating (1-5)",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  communication?: number;

  @ApiPropertyOptional({ example: 4, description: "Experience rating (1-5)" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  experience?: number;

  @ApiPropertyOptional({ example: 4, description: "Culture fit rating (1-5)" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  cultureFit?: number;

  @ApiPropertyOptional({
    enum: InterviewRecommendation,
    example: InterviewRecommendation.HIRE,
  })
  @IsOptional()
  @IsEnum(InterviewRecommendation)
  recommendation?: InterviewRecommendation;

  @ApiPropertyOptional({ example: "Great communication and technical depth" })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  feedback?: string;
}

export class ListInterviewsQueryDto {
  @ApiPropertyOptional({ enum: InterviewStatus })
  @IsOptional()
  @IsEnum(InterviewStatus)
  status?: InterviewStatus;

  @ApiPropertyOptional({ enum: InterviewType })
  @IsOptional()
  @IsEnum(InterviewType)
  type?: InterviewType;

  @ApiPropertyOptional({ example: "Acme" })
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiPropertyOptional({ example: "2026-08-01T00:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: "2026-08-31T23:59:59.000Z" })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 10, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class InterviewCalendarQueryDto {
  @ApiPropertyOptional({ enum: InterviewStatus })
  @IsOptional()
  @IsEnum(InterviewStatus)
  status?: InterviewStatus;

  @ApiPropertyOptional({ enum: InterviewType })
  @IsOptional()
  @IsEnum(InterviewType)
  type?: InterviewType;

  @ApiPropertyOptional({ example: "2026-08-01T00:00:00.000Z" })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: "2026-08-31T23:59:59.000Z" })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({ example: 50, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class UpdateInterviewStatusAdminDto {
  @ApiProperty({ enum: InterviewStatus, example: InterviewStatus.COMPLETED })
  @IsEnum(InterviewStatus)
  @IsNotEmpty()
  toStatus!: InterviewStatus;

  @ApiPropertyOptional({ example: "Forced completion after client request" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
