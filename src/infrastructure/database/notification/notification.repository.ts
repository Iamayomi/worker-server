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
import { Notification } from "./notification.entity";
import {
  NotificationStatus,
  NotificationCategory,
  NotificationType,
} from "@/common";
import { TypeOrmBaseRepository } from "../base";
import { Collections } from "@/common";

@Injectable()
export class NotificationRepository extends TypeOrmBaseRepository<Notification> {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {
    super(notificationRepository);
  }

  /**
   * Admin: list notifications across all users with filters and recipient info
   */
  async findAllAdmin(options?: {
    page?: number;
    limit?: number;
    category?: NotificationCategory;
    status?: NotificationStatus | "unread";
    type?: NotificationType;
    userId?: string;
    senderId?: string;
    q?: string;
  }): Promise<{
    items: Array<
      Notification & { recipientEmail?: string; recipientAccountType?: string }
    >;
    total: number;
  }> {
    const page = options?.page || 1;
    const limit = Math.min(options?.limit || 20, 100);

    const qb = this.notificationRepository
      .createQueryBuilder("n")
      .leftJoin(Collections.USERS, "u", "u.id = n.user_id")
      .addSelect("n.id", "id")
      .addSelect("n.user_id", "userId")
      .addSelect("n.sender_id", "senderId")
      .addSelect("n.type", "type")
      .addSelect("n.category", "category")
      .addSelect("n.title", "title")
      .addSelect("n.message", "message")
      .addSelect("n.status", "status")
      .addSelect("n.metadata", "metadata")
      .addSelect("n.sent_at", "sentAt")
      .addSelect("n.read_at", "readAt")
      .addSelect("n.created_at", "createdAt")
      .addSelect("n.updated_at", "updatedAt")
      .addSelect("u.email", "recipientEmail")
      .addSelect("u.account_type", "recipientAccountType");

    if (options?.category) {
      qb.andWhere("n.category = :category", { category: options.category });
    }
    if (options?.status) {
      if (options.status === "unread") {
        qb.andWhere("n.status != :readStatus", {
          readStatus: NotificationStatus.READ,
        });
      } else {
        qb.andWhere("n.status = :status", { status: options.status });
      }
    }
    if (options?.type) {
      qb.andWhere("n.type = :type", { type: options.type });
    }
    if (options?.userId) {
      qb.andWhere("n.user_id = :userId", { userId: options.userId });
    }
    if (options?.senderId) {
      qb.andWhere("n.sender_id = :senderId", { senderId: options.senderId });
    }
    if (options?.q) {
      qb.andWhere(
        "(n.title ILIKE :q OR u.email ILIKE :q OR n.message ILIKE :q)",
        { q: `%${options.q}%` },
      );
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .orderBy("n.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      items: rows.map(row => ({ ...row })) as Array<
        Notification & {
          recipientEmail?: string;
          recipientAccountType?: string;
        }
      >,
      total,
    };
  }

  /**
   * Admin: aggregate notification stats across all users
   */
  async getAdminStats(): Promise<{
    total: number;
    sent: number;
    delivered: number;
    failed: number;
    pending: number;
    read: number;
    unread: number;
  }> {
    const count = (status: NotificationStatus) =>
      this.notificationRepository.count({ where: { status } });
    const [total, sent, delivered, failed, pending, read, unread] =
      await Promise.all([
        this.notificationRepository.count(),
        count(NotificationStatus.SENT),
        count(NotificationStatus.DELIVERED),
        count(NotificationStatus.FAILED),
        count(NotificationStatus.PENDING),
        count(NotificationStatus.READ),
        count(NotificationStatus.PENDING),
      ]);
    return { total, sent, delivered, failed, pending, read, unread };
  }

  /**
   * Admin: delete a single notification
   */
  async deleteById(id: string): Promise<boolean> {
    const result = await this.notificationRepository.delete(id);
    return (result.affected ?? 0) > 0;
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

    const where: { user_id: string; status?: NotificationStatus } = {
      user_id: userId,
    };
    if (options?.unreadOnly) {
      where.status = NotificationStatus.PENDING;
    }

    const [items, total] = await this.notificationRepository.findAndCount({
      where,
      order: { created_at: "DESC" },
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
      where: { user_id: userId, status: NotificationStatus.PENDING },
    });
  }

  /**
   * Mark a notification as read
   */
  async markAsRead(id: string): Promise<void> {
    await this.notificationRepository.update(id, {
      status: NotificationStatus.READ,
      read_at: new Date(),
    });
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepository.update(
      { user_id: userId, status: NotificationStatus.PENDING },
      { status: NotificationStatus.READ, read_at: new Date() },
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
    if (emailId) update.email_id = emailId;
    if (status === NotificationStatus.SENT) update.sent_at = new Date();
    await this.notificationRepository.update(id, update);
  }

  /**
   * Delete all notifications for a user
   */
  async deleteByUserId(userId: string): Promise<void> {
    await this.notificationRepository.delete({ user_id: userId });
  }

  /**
   * Find notifications by user ID and type
   */
  async findByUserIdAndType(
    userId: string,
    type: string,
  ): Promise<Notification[]> {
    return await this.notificationRepository.find({
      where: { user_id: userId, type: type as any },
      order: { created_at: "DESC" },
    });
  }

  /**
   * Find notifications by status
   */
  async findByStatus(status: NotificationStatus): Promise<Notification[]> {
    return await this.notificationRepository.find({
      where: { status },
      order: { created_at: "DESC" },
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
      where: { user_id: userId },
    });
    const unread = await this.notificationRepository.count({
      where: { user_id: userId, status: NotificationStatus.PENDING },
    });
    const read = await this.notificationRepository.count({
      where: { user_id: userId, status: NotificationStatus.READ },
    });
    const sent = await this.notificationRepository.count({
      where: { user_id: userId, status: NotificationStatus.SENT },
    });

    return { total, unread, read, sent };
  }
}
