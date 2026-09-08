import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ProfileVisibility } from "@/common";
import { TalentSavedSearchRepository } from "@/infrastructure/database/talent-saved-search/talent-saved-search.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { TalentProfile as DomainTalentProfile } from "../entities/talent-profile.entity";

const MAX_NOTIFY_PER_PROFILE = 50;

/**
 * NotifySavedSearchMatchUsecase (Phase 3, task 3.4)
 * Notifies employers when a newly completed/updated public talent profile
 * matches the skills of a saved search. Called fire-and-forget from profile
 * write paths; failures never break the write.
 */
@Injectable()
export class NotifySavedSearchMatchUsecase {
  private readonly logger = new StructuredLogger(
    NotifySavedSearchMatchUsecase.name,
  );

  constructor(
    private readonly savedSearchRepo: TalentSavedSearchRepository,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  async execute(profile: DomainTalentProfile): Promise<void> {
    try {
      if (
        profile.visibility !== undefined &&
        profile.visibility !== ProfileVisibility.PUBLIC
      ) {
        return;
      }
      const skills = (profile.snapshot().skills ?? [])
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
      if (skills.length === 0) return;

      const candidates = await this.savedSearchRepo.findCandidatesForMatching();
      let notified = 0;
      for (const search of candidates) {
        if (notified >= MAX_NOTIFY_PER_PROFILE) break;
        if (search.user_id === profile.snapshot().user_id) continue;
        const wanted = (
          (search.criteria as { skills?: string[] })?.skills ?? []
        )
          .map(s => s.trim().toLowerCase())
          .filter(Boolean);
        if (wanted.length === 0) continue;
        const overlap = wanted.some(w => skills.includes(w));
        if (!overlap) continue;

        await this.notificationHandler.createInAppNotification({
          userId: search.user_id,
          category: NotificationCategory.TALENT,
          title: `New talent matches "${search.name}"`,
          message: `${profile.snapshot().first_name} ${profile.snapshot().last_name} (${profile.snapshot().professional_title ?? "Talent"}) matches your saved search.`,
          metadata: {
            savedSearchId: search.id,
            talentProfileId: profile.id,
          },
        });
        notified += 1;
      }
    } catch (error) {
      this.logger.error("Saved search matching failed", error);
    }
  }
}
