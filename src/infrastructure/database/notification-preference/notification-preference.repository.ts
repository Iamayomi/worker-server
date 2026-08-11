import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { NotificationPreference } from "./notification-preference.entity";
import { TypeOrmBaseRepository } from "../base";
import { NotificationPreferences } from "@/domain/notifications/interface/notification-preference.interface";

@Injectable()
export class NotificationPreferenceRepository extends TypeOrmBaseRepository<NotificationPreference> {
  constructor(
    @InjectRepository(NotificationPreference)
    private readonly prefRepo: Repository<NotificationPreference>,
  ) {
    super(prefRepo);
  }

  async findByUserId(userId: string): Promise<NotificationPreference | null> {
    return this.prefRepo.findOne({ where: { user_id: userId } });
  }

  async upsertByUserId(
    userId: string,
    preferences: NotificationPreferences,
  ): Promise<NotificationPreference> {
    const existing = await this.findByUserId(userId);
    if (existing) {
      existing.preferences = preferences;
      return this.prefRepo.save(existing);
    }
    return this.create({ user_id: userId, preferences });
  }
}
