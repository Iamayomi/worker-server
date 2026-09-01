import {
  EducationProps,
  EducationData,
} from "../interface/education.interface";

export class Education {
  private constructor(private readonly props: EducationProps) {}

  static create(
    props: Omit<EducationProps, "id" | "created_at" | "updated_at">,
  ): Education {
    const now = new Date();
    return new Education({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: EducationProps): Education {
    return new Education({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get talent_id(): string {
    return this.props.talent_id;
  }

  update(patch: Partial<EducationProps>): Education {
    return new Education({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): EducationProps {
    return { ...this.props };
  }

  toJSON(): EducationData {
    return {
      id: this.props.id ?? "",
      talentId: this.props.talent_id,
      institution: this.props.institution,
      degree: this.props.degree,
      fieldOfStudy: this.props.field_of_study,
      startDate: this.props.start_date,
      endDate: this.props.end_date,
      isCurrent: this.props.is_current,
      grade: this.props.grade,
      description: this.props.description,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
