import {
  IsString,
  IsEnum,
  IsIn,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsUUID,
  IsNotEmpty,
  Min,
  Max,
  MaxLength,
  ValidateNested,
  IsArray,
  ArrayMaxSize,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { DevicePlatform } from "@/infrastructure/database/device-token/device-token.entity";
import {
  NotificationType,
  NotificationCategory,
  NotificationStatus,
} from "@/infrastructure/database/notification/notification.entity";
import { AccountType } from "@/common";

export class ChannelPreferenceDto {
  @ApiPropertyOptional({
    description: "Deliver in-app notifications for this category",
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  inApp?: boolean;

  @ApiPropertyOptional({
    description: "Deliver email notifications for this category",
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  email?: boolean;

  @ApiPropertyOptional({
    description: "Deliver push notifications for this category",
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  push?: boolean;
}

export class UpdateNotificationPreferencesDto {
  @ApiPropertyOptional({ type: ChannelPreferenceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ChannelPreferenceDto)
  applications?: ChannelPreferenceDto;

  @ApiPropertyOptional({ type: ChannelPreferenceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ChannelPreferenceDto)
  offers?: ChannelPreferenceDto;

  @ApiPropertyOptional({ type: ChannelPreferenceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ChannelPreferenceDto)
  jobs?: ChannelPreferenceDto;

  @ApiPropertyOptional({ type: ChannelPreferenceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ChannelPreferenceDto)
  system?: ChannelPreferenceDto;

  @ApiPropertyOptional({ type: ChannelPreferenceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ChannelPreferenceDto)
  auth?: ChannelPreferenceDto;
}

export class RegisterDeviceTokenDto {
  @ApiProperty({ description: "FCM device token" })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ enum: DevicePlatform, description: "Device platform" })
  @IsEnum(DevicePlatform)
  platform: DevicePlatform;
}

export class ListNotificationsQueryDto {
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
  @Max(100)
  limit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  unreadOnly?: boolean;
}

export class NotificationIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class DeviceTokenParamsDto {
  @ApiProperty({ description: "FCM device token" })
  @IsString()
  @IsNotEmpty()
  token!: string;
}

export class AdminSendNotificationDto {
  @ApiProperty({
    enum: NotificationCategory,
    description: "Notification category",
  })
  @IsEnum(NotificationCategory)
  category!: NotificationCategory;

  @ApiProperty({ example: "Platform announcement" })
  @IsString()
  @IsNotEmpty()
  @Max(255)
  title!: string;

  @ApiProperty({ example: "A new feature has been released." })
  @IsString()
  @IsNotEmpty()
  message!: string;

  @ApiPropertyOptional({
    enum: NotificationType,
    default: NotificationType.IN_APP,
  })
  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @ApiPropertyOptional({ description: "Deep link for the notification" })
  @IsOptional()
  @IsString()
  @Max(2048)
  link?: string;

  @ApiPropertyOptional({
    type: [String],
    description: "Explicit recipient user IDs (single or bulk)",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsUUID(undefined, { each: true })
  userIds?: string[];

  @ApiPropertyOptional({
    enum: AccountType,
    description: "Send to all active users of this account type",
  })
  @IsOptional()
  @IsEnum(AccountType)
  accountType?: AccountType;

  @ApiPropertyOptional({
    description: "Send to all active users of every account type",
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  all?: boolean;
}

export class AdminListNotificationsQueryDto {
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
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ enum: NotificationCategory })
  @IsOptional()
  @IsEnum(NotificationCategory)
  category?: NotificationCategory;

  @ApiPropertyOptional({
    description:
      "Filter by status, or 'unread' to return notifications that are not read",
    enum: [...Object.values(NotificationStatus), "unread"],
  })
  @IsOptional()
  @IsIn([...Object.values(NotificationStatus), "unread"])
  status?: NotificationStatus | "unread";

  @ApiPropertyOptional({ enum: NotificationType })
  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @ApiPropertyOptional({ description: "Filter by recipient user ID" })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({
    description: "Search by title, message or recipient email",
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}
