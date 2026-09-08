import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationType, JobStatus } from "@/common";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { JobPolicy } from "../policies/job.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobData, JobProps } from "../interface/job.interface";
import { UpdateJobDto } from "@/presentation/jobs/dto/job.dto";
import { JobAlertMatcher } from "@/domain/job-alerts/job-alert-matcher.service";
import { JobRiskEngine } from "@/domain/job-risk/job-risk-engine.service";

/**
 * UpdateJobUseCase
 * Updates a job owned by the authenticated client.
 * Only provided fields are patched; status transitions are validated.
 */
@Injectable()
export class UpdateJobUseCase {
  private readonly logger = new StructuredLogger(UpdateJobUseCase.name);

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly policy: JobPolicy,
    private readonly jobAlertMatcher: JobAlertMatcher,
    private readonly jobRiskEngine: JobRiskEngine,
    private readonly planGuard: PlanGuardService,
  ) {}

  async execute(
    data: UpdateJobDto & { id: string; userId: string },
  ): Promise<IApiResponse<JobData>> {
    try {
      const profile = await this.clientProfileRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const job = await this.jobRepo.findByIdDomain(data.id);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      if (job.clientId !== profile.id) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "You do not have permission to update this job",
          ),
        );
      }

      if (
        data.status &&
        data.status !== job.status &&
        !this.policy.canTransition(job.status, data.status)
      ) {
        return ResponseBuilder.error(
          createBadRequestError(
            `Cannot transition job from ${job.status} to ${data.status}`,
          ),
        );
      }

      // Phase 1 (1.1): publishing (including DRAFT -> PUBLISHED) counts
      // against the plan's maxActiveJobs. The job itself is not published
      // yet, so it is not part of the count.
      if (
        data.status === JobStatus.PUBLISHED &&
        job.status !== JobStatus.PUBLISHED
      ) {
        const entitlement = await this.planGuard.getEntitlement(data.userId);
        const activeJobs = await this.jobRepo.countByClientIdAndStatus(
          profile.id,
          JobStatus.PUBLISHED,
        );
        if (activeJobs >= entitlement.limits.maxActiveJobs) {
          return ResponseBuilder.error(
            createBadRequestError(
              `You have reached the maximum of ${entitlement.limits.maxActiveJobs} active job posting(s) on the ${entitlement.effectivePlan} plan. Please upgrade to publish more jobs.`,
            ),
          );
        }
      }

      const patch: Partial<JobProps> = {};
      if (data.title !== undefined && data.title !== job.title) {
        patch.title = data.title;
      } else if (data.title !== undefined) {
        patch.title = data.title;
      }
      if (data.description !== undefined) patch.description = data.description;
      if (data.category !== undefined) patch.category = data.category;
      if (data.employmentType !== undefined)
        patch.employment_type = data.employmentType;
      if (data.workPreference !== undefined)
        patch.work_preference = data.workPreference;
      if (data.location !== undefined) patch.location = data.location;
      if (data.country !== undefined) patch.country = data.country;
      if (data.salaryMin !== undefined) patch.salary_min = data.salaryMin;
      if (data.salaryMax !== undefined) patch.salary_max = data.salaryMax;
      if (data.currency !== undefined) patch.currency = data.currency;
      if (data.cost !== undefined) patch.cost = data.cost;
      if (data.skillsRequired !== undefined)
        patch.skills_required = data.skillsRequired;
      if (data.experienceRequired !== undefined)
        patch.experience_required = data.experienceRequired;
      if (data.status !== undefined) patch.status = data.status;
      if (data.status === JobStatus.CLOSED) {
        // A closed job must not keep its search pin.
        patch.is_boosted = false;
        patch.boosted_until = null;
      }
      if (data.applicationType !== undefined)
        patch.application_type = data.applicationType;
      if (data.applicationEmail !== undefined)
        patch.application_email = data.applicationEmail;
      if (data.applicationExternalUrl !== undefined)
        patch.application_external_url = data.applicationExternalUrl;
      if (data.expiresAt !== undefined)
        patch.expires_at = new Date(data.expiresAt);

      const props = job.snapshot();
      const resolvedType =
        patch.application_type ??
        props.application_type ??
        ApplicationType.EASY_APPLY;
      const resolvedEmail =
        patch.application_email !== undefined
          ? patch.application_email
          : props.application_email;
      const resolvedUrl =
        patch.application_external_url !== undefined
          ? patch.application_external_url
          : props.application_external_url;

      if (resolvedType === ApplicationType.EMAIL && !resolvedEmail) {
        return ResponseBuilder.error(
          createBadRequestError(
            "applicationEmail is required when applicationType is email",
          ),
        );
      }
      if (resolvedType === ApplicationType.EXTERNAL_LINK && !resolvedUrl) {
        return ResponseBuilder.error(
          createBadRequestError(
            "applicationExternalUrl is required when applicationType is external_link",
          ),
        );
      }

      const updated = job.update(patch);
      const saved = await this.jobRepo.save(updated);

      if (data.status === JobStatus.CLOSED && job.status !== JobStatus.CLOSED) {
        await this.notifyApplicantsJobClosed(saved);
      }

      if (
        data.status === JobStatus.PUBLISHED &&
        job.status !== JobStatus.PUBLISHED
      ) {
        void this.jobAlertMatcher.matchJob(saved);
        void this.jobRiskEngine.assessJob(saved, profile);
      }

      this.logger.info("Job updated", { id: data.id, status: saved.status });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Job updated successfully",
      );
    } catch (error) {
      this.logger.error("Update job failed", error);
      return ResponseBuilder.internalError("Failed to update job");
    }
  }

  private async notifyApplicantsJobClosed(
    job: Awaited<ReturnType<JobRepository["save"]>>,
  ): Promise<void> {
    try {
      if (!job.id) return;
      const applications = await this.applicationRepo.findEntitiesByJobId(
        job.id,
      );
      const talentIds = Array.from(
        new Set(
          applications
            .map(app => app.talent_profile_id)
            .filter((id): id is string => Boolean(id)),
        ),
      );
      const talentProfiles = await this.talentProfileRepo.findByIds(talentIds);
      for (const talent of talentProfiles) {
        await this.notificationHandler.createInAppNotification({
          userId: talent.user_id,
          category: NotificationCategory.JOB,
          title: "Job closed",
          message: `The job "${job.title}" you applied to has been closed`,
          metadata: { jobId: job.id },
        });
      }
    } catch (error) {
      this.logger.error("Failed to notify about closed job", error);
    }
  }
}
