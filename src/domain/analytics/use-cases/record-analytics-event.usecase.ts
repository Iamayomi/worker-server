import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AnalyticsEventRepository } from "@/infrastructure/database/analytics/analytics-event.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AnalyticsEventType, AnalyticsTargetType, AccountType } from "@/common";
import { RecordAnalyticsEventData } from "../interface/analytics.interface";
import { AnalyticsEvent } from "../entities/analytics-event.entity";

export interface RecordAnalyticsEventInput {
  event_type: AnalyticsEventType;
  target_type: AnalyticsTargetType;
  target_id: string;
  actor?: {
    userId?: string;
    accountType?: string;
  } | null;
  ip_address?: string | null;
  user_agent?: string | null;
}

const VIEW_COOLDOWN_MINUTES = 60;

@Injectable()
export class RecordAnalyticsEventUseCase {
  private readonly logger = new StructuredLogger(
    RecordAnalyticsEventUseCase.name,
  );

  constructor(
    private readonly eventRepo: AnalyticsEventRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
  ) {}

  async execute(
    data: RecordAnalyticsEventInput,
  ): Promise<IApiResponse<RecordAnalyticsEventData>> {
    try {
      const actorId = data.actor?.userId || null;

      if (actorId && (await this.isSelfView(data, actorId))) {
        this.logger.debug("Ignoring self-view analytics event", {
          targetType: data.target_type,
          targetId: data.target_id,
          actorId,
        });
        return ResponseBuilder.success(
          this.buildData(data, "skipped"),
          "Event skipped",
        );
      }

      const duplicate = await this.eventRepo.existsRecentByActorAndTarget(
        data.target_type,
        data.target_id,
        data.event_type,
        actorId ?? undefined,
        data.actor?.accountType ?? undefined,
        VIEW_COOLDOWN_MINUTES,
      );
      if (duplicate) {
        return ResponseBuilder.success(
          this.buildData(data, "skipped"),
          "Event skipped",
        );
      }

      const event = AnalyticsEvent.create({
        event_type: data.event_type,
        target_type: data.target_type,
        target_id: data.target_id,
        actor_type: this.actorType(
          data.actor?.accountType as AccountType | undefined,
        ),
        actor_id: actorId,
        ip_address: data.ip_address ?? null,
        user_agent: data.user_agent ?? null,
      });

      const saved = await this.eventRepo.createFromDomain(event);

      this.logger.debug("Analytics event recorded", {
        id: saved.id,
        eventType: saved.event_type,
        targetType: saved.target_type,
        targetId: saved.target_id,
      });

      return ResponseBuilder.success(
        this.buildData(data, "recorded"),
        "Event recorded",
      );
    } catch (error) {
      this.logger.error("Record analytics event failed", error);
      return ResponseBuilder.internalError("Failed to record analytics event");
    }
  }

  private actorType(
    accountType?: AccountType,
  ): "talent" | "client" | "anonymous" {
    if (accountType === AccountType.TALENT) return "talent";
    if (accountType === AccountType.CLIENT) return "client";
    return "anonymous";
  }

  private async isSelfView(
    data: RecordAnalyticsEventInput,
    actorId: string,
  ): Promise<boolean> {
    if (data.target_type === AnalyticsTargetType.TALENT_PROFILE) {
      const profile = await this.talentProfileRepo.findById(data.target_id);
      return profile?.user_id === actorId;
    }
    if (data.target_type === AnalyticsTargetType.JOB) {
      const job = await this.jobRepo.findById(data.target_id);
      if (!job) return false;
      const profile = await this.clientProfileRepo.findById(
        job.client_profile_id,
      );
      return profile?.user_id === actorId;
    }
    return false;
  }

  private buildData(
    data: RecordAnalyticsEventInput,
    status: "recorded" | "skipped",
  ): RecordAnalyticsEventData {
    return {
      event_id: `${data.target_type}:${data.target_id}:${data.event_type}:${status}`,
      event_type: data.event_type,
      target_type: data.target_type,
      target_id: data.target_id,
    };
  }
}
