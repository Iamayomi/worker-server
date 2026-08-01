/**
 * =====================================================================================================
 * NOTIFICATION REPOSITORY - DATA ACCESS LAYER FOR NOTIFICATIONS
 * =====================================================================================================
 *
 * @fileoverview Repository for Notification entity with notification-specific operations
 * @author Worker Server Development Team
 * @version 1.0.0
 * @since 2025
 *
 * DESCRIPTION:
 * Extends base repository with notification-specific queries for
 * notification management, read tracking, and status updates.
 *
 * FEATURES:
 * - Notification creation
 * - User notification lookups
 * - Read/unread management
 * - Status updates
 *
 * =====================================================================================================
 */

import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Notification, NotificationStatus } from "./notification.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class NotificationRepository extends TypeOrmBaseRepository<Notification> {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {
    super(notificationRepository);
  }

  /**
   * Find notifications by user ID with pagination
   */
  async findByUserId(
    userId: string,
    options?: { page?: number; limit?: number; unreadOnly?: boolean },
  ): Promise<{ items: Notification[]; total: number }> {
    const page = options?.page || 1;
    const limit = Math.min(options?.limit || 20, 100);

    const where: { userId: string; status?: NotificationStatus } = { userId };
    if (options?.unreadOnly) {
      where.status = NotificationStatus.PENDING;
    }

    const [items, total] = await this.notificationRepository.findAndCount({
      where,
      order: { createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total };
  }

  /**
   * Get unread notification count for a user
   */
  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationRepository.count({
      where: { userId, status: NotificationStatus.PENDING },
    });
  }

  /**
   * Mark a notification as read
   */
  async markAsRead(id: string): Promise<void> {
    await this.notificationRepository.update(id, {
      status: NotificationStatus.READ,
      readAt: new Date(),
    });
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepository.update(
      { userId, status: NotificationStatus.PENDING },
      { status: NotificationStatus.READ, readAt: new Date() },
    );
  }

  /**
   * Update notification status
   */
  async updateStatus(
    id: string,
    status: NotificationStatus,
    emailId?: string,
  ): Promise<void> {
    const update: Partial<Notification> = { status };
    if (emailId) update.emailId = emailId;
    if (status === NotificationStatus.SENT) update.sentAt = new Date();
    await this.notificationRepository.update(id, update);
  }

  /**
   * Delete all notifications for a user
   */
  async deleteByUserId(userId: string): Promise<void> {
    await this.notificationRepository.delete({ userId });
  }

  /**
   * Find notifications by user ID and type
   */
  async findByUserIdAndType(
    userId: string,
    type: string,
  ): Promise<Notification[]> {
    return await this.notificationRepository.find({
      where: { userId, type: type as any },
      order: { createdAt: "DESC" },
    });
  }

  /**
   * Find notifications by status
   */
  async findByStatus(status: NotificationStatus): Promise<Notification[]> {
    return await this.notificationRepository.find({
      where: { status },
      order: { createdAt: "DESC" },
    });
  }

  /**
   * Get notification statistics for a user
   */
  async getNotificationStatistics(userId: string): Promise<{
    total: number;
    unread: number;
    read: number;
    sent: number;
  }> {
    const total = await this.notificationRepository.count({
      where: { userId },
    });
    const unread = await this.notificationRepository.count({
      where: { userId, status: NotificationStatus.PENDING },
    });
    const read = await this.notificationRepository.count({
      where: { userId, status: NotificationStatus.READ },
    });
    const sent = await this.notificationRepository.count({
      where: { userId, status: NotificationStatus.SENT },
    });

    return { total, unread, read, sent };
  }
}
