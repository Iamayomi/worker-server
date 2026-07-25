import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  Notification,
  NotificationStatus,
} from "./notification.entity";

@Injectable()
export class NotificationRepository {
  constructor(
    @InjectRepository(Notification)
    private readonly repository: Repository<Notification>,
  ) {}

  async create(data: Partial<Notification>): Promise<Notification> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async findById(id: string): Promise<Notification | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByUserId(
    userId: string,
    options?: { page?: number; limit?: number; unreadOnly?: boolean },
  ): Promise<{ items: Notification[]; total: number }> {
    const page = options?.page || 1;
    const limit = Math.min(options?.limit || 20, 100);

    const where: any = { userId };
    if (options?.unreadOnly) {
      where.status = NotificationStatus.PENDING;
    }

    const [items, total] = await this.repository.findAndCount({
      where,
      order: { createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total };
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.repository.count({
      where: { userId, status: NotificationStatus.PENDING },
    });
  }

  async markAsRead(id: string): Promise<void> {
    await this.repository.update(id, {
      status: NotificationStatus.READ,
      readAt: new Date(),
    });
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.repository.update(
      { userId, status: NotificationStatus.PENDING },
      { status: NotificationStatus.READ, readAt: new Date() },
    );
  }

  async updateStatus(
    id: string,
    status: NotificationStatus,
    emailId?: string,
  ): Promise<void> {
    const update: any = { status };
    if (emailId) update.emailId = emailId;
    if (status === NotificationStatus.SENT) update.sentAt = new Date();
    await this.repository.update(id, update);
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.repository.delete({ userId });
  }
}
