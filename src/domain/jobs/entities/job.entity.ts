import { ApplicationType, JobStatus } from "@/common";
import { JobProps, JobData } from "../interface/job.interface";

export class Job {
  private constructor(private readonly props: JobProps) {}

  static create(
    props: Omit<JobProps, "id" | "created_at" | "updated_at">,
  ): Job {
    const now = new Date();
    return new Job({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: JobProps): Job {
    return new Job({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get clientId(): string {
    return this.props.client_id;
  }

  get title(): string {
    return this.props.title;
  }

  get status(): JobStatus {
    return this.props.status;
  }

  get applicationType(): ApplicationType {
    return this.props.application_type;
  }

  update(patch: Partial<JobProps>): Job {
    return new Job({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): JobProps {
    return { ...this.props };
  }

  toJSON(): JobData {
    return {
      id: this.props.id ?? "",
      clientProfileId: this.props.client_id,
      title: this.props.title,
      description: this.props.description,
      category: this.props.category,
      employmentType: this.props.employment_type,
      workPreference: this.props.work_preference,
      location: this.props.location,
      country: this.props.country,
      salaryMin: this.props.salary_min,
      salaryMax: this.props.salary_max,
      currency: this.props.currency,
      cost: this.props.cost,
      skillsRequired: this.props.skills_required,
      experienceRequired: this.props.experience_required,
      status: this.props.status,
      applicationType: this.props.application_type,
      applicationEmail: this.props.application_email,
      applicationExternalUrl: this.props.application_external_url,
      expiresAt: this.props.expires_at,
      isBoosted: this.props.is_boosted,
      boostedUntil: this.props.boosted_until,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
