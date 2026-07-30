import { ApplicationStatus } from "@/common";
import {
  ApplicationProps,
  ApplicationData,
} from "../interface/application.interface";

export class Application {
  private constructor(private readonly props: ApplicationProps) {}

  static create(
    props: Omit<
      ApplicationProps,
      "id" | "status" | "created_at" | "updated_at"
    > & {
      status?: ApplicationStatus;
    },
  ): Application {
    const now = new Date();
    return new Application({
      ...props,
      status: props.status || ApplicationStatus.PENDING,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: ApplicationProps): Application {
    return new Application({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get talent_id(): string {
    return this.props.talent_id;
  }

  get job_id(): string {
    return this.props.job_id;
  }

  get status(): ApplicationStatus {
    return this.props.status;
  }

  update(patch: Partial<ApplicationProps>): Application {
    return new Application({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): ApplicationProps {
    return { ...this.props };
  }

  toJSON(): ApplicationData {
    return {
      id: this.props.id,
      jobId: this.props.job_id,
      talentId: this.props.talent_id,
      status: this.props.status,
      coverLetter: this.props.cover_letter,
      proposedRate: this.props.proposed_rate,
      currency: this.props.currency,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
