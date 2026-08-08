import {
  WorkExperienceProps,
  WorkExperienceData,
} from "../interface/work-experience.interface";

export class WorkExperience {
  private constructor(private readonly props: WorkExperienceProps) {}

  static create(
    props: Omit<WorkExperienceProps, "id" | "created_at" | "updated_at">,
  ): WorkExperience {
    const now = new Date();
    return new WorkExperience({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: WorkExperienceProps): WorkExperience {
    return new WorkExperience({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get talent_id(): string {
    return this.props.talent_id;
  }

  update(patch: Partial<WorkExperienceProps>): WorkExperience {
    return new WorkExperience({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): WorkExperienceProps {
    return { ...this.props };
  }

  toJSON(): WorkExperienceData {
    return {
      id: this.props.id ?? "",
      talentId: this.props.talent_id,
      companyName: this.props.company_name,
      role: this.props.role,
      description: this.props.description,
      startDate: this.props.start_date,
      endDate: this.props.end_date,
      isCurrent: this.props.is_current,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
