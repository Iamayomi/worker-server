import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { NotificationPreferenceEntity } from "./notification-preference.entity";
import { TypeOrmBaseRepository } from "../base";
import { NotificationPreferences } from "@/domain/notifications/interface/notification-preference.interface";

@Injectable()
export class NotificationPreferenceRepository extends TypeOrmBaseRepository<NotificationPreferenceEntity> {
  constructor(
    @InjectRepository(NotificationPreferenceEntity)
    private readonly prefRepo: Repository<NotificationPreferenceEntity>,
  ) {
    super(prefRepo);
  }

  async findByUserId(
    userId: string,
  ): Promise<NotificationPreferenceEntity | null> {
    return this.prefRepo.findOne({ where: { userId } });
  }

  async upsertByUserId(
    userId: string,
    preferences: NotificationPreferences,
  ): Promise<NotificationPreferenceEntity> {
    const existing = await this.findByUserId(userId);
    if (existing) {
      existing.preferences = preferences;
      return this.prefRepo.save(existing);
    }
    return this.create({ userId, preferences });
  }
}
