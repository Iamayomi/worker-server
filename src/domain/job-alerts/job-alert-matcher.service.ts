import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobAlertRepository } from "@/infrastructure/database/job-alerts/job-alert.repository";
import { JobRiskAssessmentRepository } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { Job } from "../jobs/entities/job.entity";
import { JobStatus, JobRiskStatus } from "@/common";
import { JobProps } from "../jobs/interface/job.interface";
import { JobAlert } from "./entities/job-alert.entity";

@Injectable()
export class JobAlertMatcher {
  private readonly logger = new StructuredLogger(JobAlertMatcher.name);

  constructor(
    private readonly jobAlertRepo: JobAlertRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly jobRiskRepo: JobRiskAssessmentRepository,
  ) {}

  /** Returns the number of users notified for a newly published job. */
  async matchJob(job: Job): Promise<number> {
    try {
      const props = job.snapshot();
      if (props.status !== JobStatus.PUBLISHED) {
        return 0;
      }

      const assessment = props.id
        ? await this.jobRiskRepo.findByJobIdDomain(props.id)
        : null;
      if (assessment && assessment.status === JobRiskStatus.BLOCKED) {
        this.logger.info(
          "Job alert matching skipped (blocked by risk engine)",
          {
            jobId: props.id,
          },
        );
        return 0;
      }

      const alerts = await this.jobAlertRepo.findActiveAlerts();
      const matches = alerts.filter(alert => this.matchesAlert(alert, props));

      const seen = new Set<string>();
      let notified = 0;
      for (const alert of matches) {
        const userId = alert.user_id;
        if (seen.has(userId)) {
          continue;
        }
        seen.add(userId);
        try {
          await this.notificationHandler.createInAppNotification({
            userId,
            category: NotificationCategory.JOB,
            title: "New job matches your alert",
            message: `"${props.title}" is now live and matches your job alert.`,
            metadata: { jobId: props.id, alertId: alert.id },
          });
          notified += 1;
        } catch (error) {
          this.logger.error("Failed to notify job alert subscriber", error);
        }
      }

      if (notified > 0) {
        this.logger.info("Job alert matches notified", {
          jobId: props.id,
          notified,
        });
      }

      return notified;
    } catch (error) {
      this.logger.error("Job alert matching failed", error);
      return 0;
    }
  }

  private matchesAlert(alert: JobAlert, job: JobProps): boolean {
    const role = alert.snapshot().role?.trim();
    const location = alert.snapshot().location?.trim();
    const skills = alert.snapshot().skills ?? [];

    // Require at least one content filter, otherwise it would match everything.
    if (!role && !location && skills.length === 0) {
      return false;
    }

    if (role) {
      const haystack =
        `${job.title} ${job.category ?? ""} ${job.description ?? ""}`.toLowerCase();
      const ok = role
        .split(/\s+/)
        .some(word => haystack.includes(word.toLowerCase()));
      if (!ok) {
        return false;
      }
    }

    if (location) {
      const wanted = location.toLowerCase();
      const jobLocation = `${job.location ?? ""} ${
        job.country ?? ""
      } ${job.work_preference ?? ""}`.toLowerCase();
      const remoteWanted = /\bremote\b|\bhybrid\b/.test(wanted);
      const jobIsRemote = /\bremote\b|\bhybrid\b/.test(jobLocation);
      const ok =
        jobLocation.includes(wanted) ||
        (job.location && wanted.includes(job.location.toLowerCase())) ||
        (remoteWanted && jobIsRemote);
      if (!ok) {
        return false;
      }
    }

    if (alert.snapshot().country?.trim()) {
      const wantedCountry = alert.snapshot().country.trim().toLowerCase();
      if ((job.country ?? "").toLowerCase() !== wantedCountry) {
        return false;
      }
    }

    const salaryMin = alert.snapshot().salary_min;
    if (salaryMin != null) {
      if (job.salary_min == null || job.salary_min < salaryMin) {
        return false;
      }
    }

    if (alert.snapshot().currency?.trim() && job.currency) {
      if (
        job.currency.toUpperCase() !==
        alert.snapshot().currency.trim().toUpperCase()
      ) {
        return false;
      }
    }

    if (skills.length > 0) {
      const jobSkills = (job.skills_required ?? []).map(skill =>
        skill.toLowerCase(),
      );
      const ok = skills.some(skill =>
        jobSkills.includes(skill.trim().toLowerCase()),
      );
      if (!ok) {
        return false;
      }
    }

    return true;
  }
}
