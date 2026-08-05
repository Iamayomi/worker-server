import { SavedJobProps, SavedJobData } from "../interface/saved-job.interface";

export class SavedJob {
  private constructor(private readonly props: SavedJobProps) {}

  static create(
    props: Omit<SavedJobProps, "id" | "created_at" | "updated_at">,
  ): SavedJob {
    const now = new Date();
    return new SavedJob({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: SavedJobProps): SavedJob {
    return new SavedJob({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get talent_profile_id(): string {
    return this.props.talent_profile_id;
  }

  get job_id(): string {
    return this.props.job_id;
  }

  snapshot(): SavedJobProps {
    return { ...this.props };
  }

  toJSON(): SavedJobData {
    return {
      id: this.props.id ?? "",
      talentProfileId: this.props.talent_profile_id,
      jobId: this.props.job_id,
      createdAt: this.props.created_at,
    };
  }
}
