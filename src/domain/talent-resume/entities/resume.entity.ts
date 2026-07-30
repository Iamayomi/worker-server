import { ResumeProps, ResumeData } from "../interfaces/resume.interface";

export class Resume {
  private constructor(private readonly props: ResumeProps) {}

  static create(
    props: Omit<ResumeProps, "id" | "created_at" | "updated_at">,
  ): Resume {
    const now = new Date();
    return new Resume({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: ResumeProps): Resume {
    return new Resume({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get talent_id(): string {
    return this.props.talent_id;
  }

  get is_primary(): boolean {
    return this.props.is_primary;
  }

  update(patch: Partial<ResumeProps>): Resume {
    return new Resume({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): ResumeProps {
    return { ...this.props };
  }

  toJSON(): ResumeData {
    return {
      id: this.props.id ?? "",
      talentId: this.props.talent_id,
      name: this.props.name,
      fileUrl: this.props.file_url,
      fileType: this.props.file_type,
      isPrimary: this.props.is_primary,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
