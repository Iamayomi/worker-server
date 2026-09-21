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
  BadRequestException,
  NotFoundException,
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
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { NotificationRepository } from "@/infrastructure/database/notification/notification.repository";
import { NotificationPreferenceRepository } from "@/infrastructure/database/notification-preference/notification-preference.repository";
import { DeviceTokenRepository } from "@/infrastructure/database/device-token/device-token.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { ChatGateway } from "@/infrastructure/chat/chat.gateway";
import { User as DomainUser } from "@/domain/user/entities/user.entity";
import { UserRole, UserStatus, NotificationType } from "@/common";
import {
  resolvePreferences,
  mergePreferences,
} from "@/common/interface/notification-preference.interface";
import {
  RegisterDeviceTokenDto,
  ListNotificationsQueryDto,
  NotificationIdParamsDto,
  DeviceTokenParamsDto,
  UpdateNotificationPreferencesDto,
  AdminSendNotificationDto,
  AdminListNotificationsQueryDto,
} from "./dto/notification.dto";

@ApiTags("Notifications")
@Controller("notifications")
@UseGuards(BearerTokenGuard, RolesGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(
    private readonly notificationRepo: NotificationRepository,
    private readonly deviceTokenRepo: DeviceTokenRepository,
    private readonly preferenceRepo: NotificationPreferenceRepository,
    private readonly userRepo: UserRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly chatGateway: ChatGateway,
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

  @Get("admin/all")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "List all notifications across users (admin)" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notifications retrieved successfully",
  })
  async listAdminNotifications(@Query() query: AdminListNotificationsQueryDto) {
    return this.notificationRepo.findAllAdmin({
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      category: query.category,
      status: query.status,
      type: query.type,
      userId: query.userId,
      q: query.q,
    });
  }

  @Get("admin/sent")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "List notifications sent by the current admin (admin)",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notifications retrieved successfully",
  })
  async listSentNotifications(
    @Query() query: AdminListNotificationsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.notificationRepo.findAllAdmin({
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      category: query.category,
      status: query.status,
      type: query.type,
      q: query.q,
      senderId: user.userId,
    });
  }

  @Get("admin/received")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "List notifications received by the current admin (admin)",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notifications retrieved successfully",
  })
  async listReceivedNotifications(
    @Query() query: AdminListNotificationsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.notificationRepo.findAllAdmin({
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      category: query.category,
      status: query.status,
      type: query.type,
      q: query.q,
      userId: user.userId,
    });
  }

  @Get("admin/stats")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Get notification statistics across users (admin)" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notification statistics retrieved successfully",
  })
  async getAdminNotificationStats() {
    return this.notificationRepo.getAdminStats();
  }

  @Post("admin/send")
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Send a notification to one or many users (admin)" })
  @ApiBody({ type: AdminSendNotificationDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Notification(s) sent successfully",
  })
  async sendAdminNotification(
    @Body() dto: AdminSendNotificationDto,
    @HttpUser() user: UserContext,
  ) {
    const recipients = await this.resolveAdminRecipients(dto);
    if (recipients.length === 0) {
      throw new BadRequestException("No matching recipients found");
    }

    const metadata = dto.link ? { link: dto.link } : undefined;

    for (const recipient of recipients) {
      if (recipient.status !== UserStatus.ACTIVE) continue;

      if (dto.type === NotificationType.PUSH) {
        await this.notificationHandler.createPushNotification({
          userId: recipient.id,
          category: dto.category,
          title: dto.title,
          message: dto.message,
          metadata,
          senderId: user.userId,
        });
      } else {
        await this.notificationHandler.createInAppNotification({
          userId: recipient.id,
          category: dto.category,
          title: dto.title,
          message: dto.message,
          metadata,
          senderId: user.userId,
        });
      }

      this.chatGateway.emitToUser(recipient.id, "notification.created", {
        userId: recipient.id,
        category: dto.category,
        type: dto.type ?? NotificationType.IN_APP,
        title: dto.title,
        message: dto.message,
        metadata,
        createdAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      recipientCount: recipients.length,
      senderId: user.userId,
    };
  }

  @Delete("admin/:id")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({ summary: "Delete a notification (admin)" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Notification deleted successfully",
  })
  async deleteAdminNotification(@Param() params: NotificationIdParamsDto) {
    const deleted = await this.notificationRepo.deleteById(params.id);
    if (!deleted) {
      throw new NotFoundException("Notification not found");
    }
    return { success: true };
  }

  private async resolveAdminRecipients(
    dto: AdminSendNotificationDto,
  ): Promise<DomainUser[]> {
    const isActive = (u: DomainUser) => u.status === UserStatus.ACTIVE;

    if (dto.userIds?.length) {
      const found: DomainUser[] = [];
      for (const id of dto.userIds) {
        const user = await this.userRepo.findByIdDomain(id);
        if (user) found.push(user);
      }
      return found.filter(isActive);
    }

    if (dto.accountType) {
      const all = await this.userRepo.findByAccountType(dto.accountType);
      return all.filter(isActive);
    }

    if (dto.all) {
      return this.userRepo.findActiveUsers();
    }

    return [];
  }
}
