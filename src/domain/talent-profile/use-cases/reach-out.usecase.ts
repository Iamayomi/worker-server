import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  AccountType,
  PlanType,
  ProfileVisibility,
  WorkPreference,
} from "@/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import {
  TalentOutreachRepository,
  TalentOutreachStatus,
} from "@/infrastructure/database/talent-outreach/talent-outreach.repository";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { UsageLimitService } from "@/infrastructure/cache/usage-limit.service";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface ReachOutInput {
  talentProfileId: string;
  clientUserId: string;
  roleTitle: string;
  message: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  workPreference?: WorkPreference;
}

export interface ReachOutData {
  id: string;
  talentUserId: string;
  roleTitle: string;
  status: string;
  remainingThisMonth: number;
  createdAt: Date;
}

/**
 * ReachOutUseCase (Phase 3, task 3.3)
 * Sends a structured "interest" message from an employer to a talent with a
 * public profile. Templated content only (role, salary range, work
 * preference + free-text pitch) — not free-form chat. Pro+ gated and
 * monthly rate-limited (Pro 50, Enterprise unlimited).
 */
@Injectable()
export class ReachOutUseCase {
  private readonly logger = new StructuredLogger(ReachOutUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly outreachRepo: TalentOutreachRepository,
    private readonly planGuard: PlanGuardService,
    private readonly usageLimitService: UsageLimitService,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  async execute(input: ReachOutInput): Promise<IApiResponse<ReachOutData>> {
    try {
      const denied = await this.planGuard.requirePlan(
        input.clientUserId,
        PlanType.PRO,
        "Talent outreach",
      );
      if (denied) {
        return ResponseBuilder.error(createBadRequestError(denied));
      }

      const client = await this.userRepo.findByIdDomain(input.clientUserId);
      if (!client || client.account_type !== AccountType.CLIENT) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Only employer accounts can reach out to talent",
          ),
        );
      }

      const profile = await this.talentProfileRepo.findById(
        input.talentProfileId,
      );
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }
      const talent = this.talentProfileRepo.toDomain(profile);
      if (
        talent.visibility !== undefined &&
        talent.visibility !== ProfileVisibility.PUBLIC
      ) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }

      if (talent.user_id === input.clientUserId) {
        return ResponseBuilder.error(
          createBadRequestError("You cannot reach out to yourself"),
        );
      }

      const roleTitle = input.roleTitle.trim();
      const message = input.message.trim();
      if (!roleTitle || !message) {
        return ResponseBuilder.error(
          createBadRequestError("roleTitle and message are required"),
        );
      }
      if (message.length > 2000) {
        return ResponseBuilder.error(
          createBadRequestError("message must be at most 2000 characters"),
        );
      }

      const entitlement = await this.planGuard.getEntitlement(
        input.clientUserId,
      );
      const usage = await this.usageLimitService.checkMonthlyLimit(
        input.clientUserId,
        "talent-outreach",
        entitlement.limits.maxMonthlyOutreach,
      );
      if (!usage.allowed) {
        return ResponseBuilder.error(
          createBadRequestError(
            `You have reached the monthly limit of ${entitlement.limits.maxMonthlyOutreach} talent outreach messages on the ${entitlement.effectivePlan} plan.`,
          ),
        );
      }

      const saved = await this.outreachRepo.create({
        client_user_id: input.clientUserId,
        talent_user_id: talent.user_id,
        talent_profile_id: talent.id,
        role_title: roleTitle.slice(0, 255),
        message,
        salary_min: input.salaryMin ?? null,
        salary_max: input.salaryMax ?? null,
        salary_currency: (input.salaryCurrency ?? "NGN").slice(0, 5),
        work_preference: input.workPreference ?? null,
        status: TalentOutreachStatus.SENT,
      });

      await this.notificationHandler.createInAppNotification({
        userId: talent.user_id,
        category: NotificationCategory.OUTREACH,
        title: `New opportunity: ${roleTitle}`,
        message: `${message.slice(0, 160)}${message.length > 160 ? "…" : ""}`,
        metadata: {
          outreachId: saved.id,
          talentProfileId: talent.id,
          clientUserId: input.clientUserId,
        },
      });

      this.logger.info("Talent outreach sent", {
        outreachId: saved.id,
        clientUserId: input.clientUserId,
        talentUserId: talent.user_id,
      });

      return ResponseBuilder.success(
        {
          id: saved.id,
          talentUserId: talent.user_id,
          roleTitle: saved.role_title,
          status: saved.status,
          remainingThisMonth:
            usage.remaining === Infinity ? -1 : usage.remaining,
          createdAt: saved.created_at,
        },
        "Outreach sent successfully",
      );
    } catch (error) {
      this.logger.error("Reach out failed", error);
      return ResponseBuilder.internalError("Failed to send outreach");
    }
  }
}
