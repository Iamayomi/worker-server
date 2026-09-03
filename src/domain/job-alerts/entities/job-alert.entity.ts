import { JobAlertProps, JobAlertData } from "../interface/job-alert.interface";

export class JobAlert {
  private constructor(private readonly props: JobAlertProps) {}

  static create(
    props: Omit<JobAlertProps, "id" | "created_at" | "updated_at">,
  ): JobAlert {
    const now = new Date();
    return new JobAlert({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: JobAlertProps): JobAlert {
    return new JobAlert({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get active(): boolean {
    return this.props.active;
  }

  update(patch: Partial<JobAlertProps>): JobAlert {
    return new JobAlert({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): JobAlertProps {
    return { ...this.props };
  }

  toJSON(): JobAlertData {
    return {
      id: this.props.id ?? "",
      role: this.props.role ?? null,
      location: this.props.location ?? null,
      country: this.props.country ?? null,
      salaryMin: this.props.salary_min ?? null,
      currency: this.props.currency ?? null,
      skills: this.props.skills,
      active: this.props.active,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
