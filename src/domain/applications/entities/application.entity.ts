import { ApplicationStatus } from "@/common";
import {
  ApplicationProps,
  ApplicationData,
} from "../interface/application.interface";

export class Application {
  private constructor(private readonly props: ApplicationProps) {}

  static create(
    props: Omit<ApplicationProps, "id" | "created_at" | "updated_at">,
  ): Application {
    const now = new Date();
    return new Application({
      ...props,
      status: props.status ?? ApplicationStatus.APPLIED,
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

  get job_id(): string {
    return this.props.job_id;
  }

  get talent_profile_id(): string {
    return this.props.talent_profile_id;
  }

  get status(): ApplicationStatus {
    return this.props.status;
  }

  get rejection_reason(): string | undefined {
    return this.props.rejection_reason;
  }

  get applicant_name(): string {
    return this.props.applicant_name;
  }

  get applicant_email(): string {
    return this.props.applicant_email;
  }

  get applicant_phone(): string | undefined {
    return this.props.applicant_phone;
  }

  get years_of_experience(): number | undefined {
    return this.props.years_of_experience;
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
      id: this.props.id ?? "",
      jobId: this.props.job_id,
      talentId: this.props.talent_profile_id,
      status: this.props.status,
      applicantName: this.props.applicant_name,
      applicantEmail: this.props.applicant_email,
      applicantPhone: this.props.applicant_phone,
      yearsOfExperience: this.props.years_of_experience,
      coverLetter: this.props.cover_letter,
      proposedRate: this.props.proposed_rate,
      currency: this.props.currency,
      clientNote: this.props.client_note,
      rejectionReason: this.props.rejection_reason,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
