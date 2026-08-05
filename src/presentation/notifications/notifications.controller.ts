import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiBody,
  ApiQuery,
} from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { NotificationRepository } from "@/infrastructure/database/notification/notification.repository";
import { NotificationPreferenceRepository } from "@/infrastructure/database/notification-preference/notification-preference.repository";
import { DeviceTokenRepository } from "@/infrastructure/database/device-token/device-token.repository";
import {
  resolvePreferences,
  mergePreferences,
} from "@/domain/notifications/interface/notification-preference.interface";
import {
  RegisterDeviceTokenDto,
  ListNotificationsQueryDto,
  NotificationIdParamsDto,
  DeviceTokenParamsDto,
  UpdateNotificationPreferencesDto,
} from "./dto/notification.dto";

@ApiTags("Notifications")
@Controller("notifications")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(
    private readonly notificationRepo: NotificationRepository,
    private readonly deviceTokenRepo: DeviceTokenRepository,
    private readonly preferenceRepo: NotificationPreferenceRepository,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List my notifications" })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  @ApiQuery({ name: "unreadOnly", required: false })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notifications retrieved successfully",
  })
  async listNotifications(
    @HttpUser() user: UserContext,
    @Query() query: ListNotificationsQueryDto,
  ) {
    return this.notificationRepo.findByUserId(user.userId, {
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      unreadOnly: query.unreadOnly ?? false,
    });
  }

  @Get("unread-count")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get unread notification count" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Unread count retrieved successfully",
  })
  async getUnreadCount(@HttpUser() user: UserContext) {
    const count = await this.notificationRepo.getUnreadCount(user.userId);
    return { unread_count: count };
  }

  @Get("preferences")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get my notification preferences" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notification preferences retrieved successfully",
  })
  async getPreferences(@HttpUser() user: UserContext) {
    const existing = await this.preferenceRepo.findByUserId(user.userId);
    return { preferences: resolvePreferences(existing?.preferences) };
  }

  @Patch("preferences")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update my notification preferences",
    description:
      "Merges the supplied category x channel toggles with the user's existing preferences.",
  })
  @ApiBody({ type: UpdateNotificationPreferencesDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notification preferences updated successfully",
  })
  async updatePreferences(
    @Body() dto: UpdateNotificationPreferencesDto,
    @HttpUser() user: UserContext,
  ) {
    const existing = await this.preferenceRepo.findByUserId(user.userId);
    const resolved = resolvePreferences(existing?.preferences);
    const preferences = mergePreferences(resolved, dto);
    await this.preferenceRepo.upsertByUserId(user.userId, preferences);
    return { preferences };
  }

  @Patch(":id/read")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Mark notification as read" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notification marked as read",
  })
  async markAsRead(@Param() params: NotificationIdParamsDto) {
    await this.notificationRepo.markAsRead(params.id);
    return { success: true };
  }

  @Patch("read-all")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Mark all notifications as read" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "All notifications marked as read",
  })
  async markAllAsRead(@HttpUser() user: UserContext) {
    await this.notificationRepo.markAllAsRead(user.userId);
    return { success: true };
  }

  @Post("device-token")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Register a device token for push notifications" })
  @ApiBody({ type: RegisterDeviceTokenDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Device token registered successfully",
  })
  async registerDeviceToken(
    @Body() dto: RegisterDeviceTokenDto,
    @HttpUser() user: UserContext,
  ) {
    const existing = await this.deviceTokenRepo.findByToken(dto.token);
    if (existing) {
      if (existing.user_id !== user.userId) {
        await this.deviceTokenRepo.update(existing.id, {
          user_id: user.userId,
          platform: dto.platform,
          is_active: true,
        });
      } else if (!existing.is_active) {
        await this.deviceTokenRepo.update(existing.id, { is_active: true });
      }
      return { success: true };
    }

    await this.deviceTokenRepo.create({
      user_id: user.userId,
      token: dto.token,
      platform: dto.platform,
    });

    return { success: true };
  }

  @Delete("device-token/:token")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unregister a device token" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Device token unregistered successfully",
  })
  async unregisterDeviceToken(@Param() params: DeviceTokenParamsDto) {
    const existing = await this.deviceTokenRepo.findByToken(params.token);
    if (existing) {
      await this.deviceTokenRepo.update(existing.id, { is_active: false });
    }
    return { success: true };
  }
}
