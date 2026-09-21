import { Injectable } from "@nestjs/common";
import { ApplicationStatus, ProfileVisibility } from "@/common";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { Application } from "../entities/application.entity";
import { ApplicationEvent } from "../entities/application-event.entity";
import {
  ApplicationData,
  TalentApplicationSummary,
} from "../interface/application.interface";

/**
 * Combined policy & view service for applications.
 *
 * - State-machine rules for status transitions (talent/client actions)
 * - View rules for what each party may see on an application
 */
@Injectable()
export class ApplicationPolicy {
  constructor(
    private readonly jobRepo: JobRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
  ) {}

  /**
   * State-machine rules for application status transitions.
   * Transitions only move forward; the talent owns withdraw/accept, the
   * client owns the pipeline actions.
   */
  canTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
    const transitions: Record<ApplicationStatus, ApplicationStatus[]> = {
      [ApplicationStatus.APPLIED]: [
        ApplicationStatus.UNDER_REVIEW,
        ApplicationStatus.REJECTED,
        ApplicationStatus.WITHDRAWN,
      ],
      [ApplicationStatus.UNDER_REVIEW]: [
        ApplicationStatus.SHORTLISTED,
        ApplicationStatus.REJECTED,
        ApplicationStatus.WITHDRAWN,
      ],
      [ApplicationStatus.SHORTLISTED]: [
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.REJECTED,
        ApplicationStatus.WITHDRAWN,
      ],
      [ApplicationStatus.INTERVIEW]: [
        ApplicationStatus.OFFERED,
        ApplicationStatus.REJECTED,
        ApplicationStatus.WITHDRAWN,
      ],
      [ApplicationStatus.OFFERED]: [
        ApplicationStatus.ACCEPTED,
        ApplicationStatus.REJECTED,
        ApplicationStatus.WITHDRAWN,
      ],
      [ApplicationStatus.ACCEPTED]: [],
      [ApplicationStatus.REJECTED]: [],
      [ApplicationStatus.WITHDRAWN]: [],
    };
    return transitions[from]?.includes(to) ?? false;
  }

  /**
   * Talent view: the job summary (and the client's company).
   */
  async forTalent(
    application: Application,
    events: ApplicationEvent[],
  ): Promise<ApplicationData> {
    const job = await this.jobRepo.findByIdDomain(application.job_id);
    const clientProfile = job
      ? await this.clientProfileRepo.findById(job.clientId)
      : null;

    const snapshot = job?.snapshot();

    return {
      ...application.toJSON(),
      events: events.map(e => e.toJSON()),
      job:
        job && clientProfile
          ? {
              id: job.id ?? "",
              title: job.title,
              companyName: clientProfile.company_name,
              employmentType: snapshot?.employment_type,
              workPreference: snapshot?.work_preference,
              location: snapshot?.location ?? "",
              status: job.status,
              salaryMin: snapshot?.salary_min,
              salaryMax: snapshot?.salary_max,
              currency: snapshot?.currency,
            }
          : undefined,
    };
  }

  /**
   * Client view: the talent summary, honoring the talent's profile
   * visibility (private profiles expose only name and title).
   */
  async forClient(
    application: Application,
    events: ApplicationEvent[],
  ): Promise<ApplicationData> {
    const talent = await this.talentProfileRepo.findById(
      application.talent_profile_id,
    );

    const snapshot = application.snapshot();
    const rawName = (snapshot.applicant_name ?? "").trim();
    const nameParts = rawName ? rawName.split(" ") : [];
    const [firstName = "", ...rest] = nameParts;
    const summary: TalentApplicationSummary = talent
      ? this.toTalentSummary(talent)
      : {
          id: snapshot.talent_profile_id,
          firstName,
          lastName: rest.join(" "),
          visibility: ProfileVisibility.PUBLIC,
        };

    return {
      ...application.toJSON(),
      events: events.map(e => e.toJSON()),
      talent: summary,
    };
  }

  private toTalentSummary(
    talent: Awaited<ReturnType<TalentProfileRepository["findById"]>>,
  ): TalentApplicationSummary {
    const base: TalentApplicationSummary = {
      id: talent?.id ?? "",
      firstName: talent?.first_name ?? "",
      lastName: talent?.last_name ?? "",
      professionalTitle: talent?.professional_title,
      visibility: talent?.visibility ?? ProfileVisibility.PUBLIC,
    };

    if (talent?.visibility === ProfileVisibility.PRIVATE) {
      return base;
    }

    return {
      ...base,
      country: talent?.country,
      skills: talent?.skills,
      yearsOfExperience: talent?.years_of_experience,
      avatarUrl: talent?.avatar_url,
      resumeUrl: talent?.resume_url,
    };
  }
}
