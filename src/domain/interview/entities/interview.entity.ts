import { InterviewStatus } from "@/common";
import {
  InterviewProps,
  InterviewData,
} from "../interface/interview.interface";

export class Interview {
  private constructor(private readonly props: InterviewProps) {}

  static create(
    props: Omit<Partial<InterviewProps>, "id" | "created_at" | "updated_at">,
  ): Interview {
    const now = new Date();
    return new Interview({
      ...props,
      status: props.status ?? InterviewStatus.INVITED,
      reschedule_count: props.reschedule_count ?? 0,
      reminder_job_ids: props.reminder_job_ids ?? [],
      created_at: now,
      updated_at: now,
    } as InterviewProps);
  }

  static fromPersistence(props: InterviewProps): Interview {
    return new Interview({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get application_id(): string {
    return this.props.application_id;
  }

  get job_id(): string {
    return this.props.job_id;
  }

  get company_id(): string {
    return this.props.company_id;
  }

  get candidate_id(): string {
    return this.props.candidate_id;
  }

  get type(): InterviewProps["type"] {
    return this.props.type;
  }

  get status(): InterviewStatus {
    return this.props.status;
  }

  get scheduled_at(): Date {
    return this.props.scheduled_at;
  }

  get timezone(): string {
    return this.props.timezone;
  }

  get duration_minutes(): number {
    return this.props.duration_minutes;
  }

  get meeting_link(): string | undefined {
    return this.props.meeting_link;
  }

  get video_provider(): string | undefined {
    return this.props.video_provider;
  }

  get google_event_id(): string | undefined {
    return this.props.google_event_id;
  }

  get location(): string | undefined {
    return this.props.location;
  }

  get rating(): number | undefined {
    return this.props.rating;
  }

  get technical_skills_rating(): number | undefined {
    return this.props.technical_skills_rating;
  }

  get communication_rating(): number | undefined {
    return this.props.communication_rating;
  }

  get experience_rating(): number | undefined {
    return this.props.experience_rating;
  }

  get culture_fit_rating(): number | undefined {
    return this.props.culture_fit_rating;
  }

  get recommendation(): InterviewProps["recommendation"] {
    return this.props.recommendation;
  }

  get feedback(): string | undefined {
    return this.props.feedback;
  }

  get reschedule_count(): number {
    return this.props.reschedule_count;
  }

  get proposed_reschedule_at(): Date | undefined {
    return this.props.proposed_reschedule_at;
  }

  get reschedule_requested_at(): Date | undefined {
    return this.props.reschedule_requested_at;
  }

  get reminder_job_ids(): string[] {
    return this.props.reminder_job_ids ?? [];
  }

  update(patch: Partial<InterviewProps>): Interview {
    return new Interview({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): InterviewProps {
    return { ...this.props };
  }

  toJSON(): InterviewData {
    return {
      id: this.props.id ?? "",
      applicationId: this.props.application_id,
      jobId: this.props.job_id,
      companyId: this.props.company_id,
      candidateId: this.props.candidate_id,
      type: this.props.type,
      status: this.props.status,
      scheduledAt: this.props.scheduled_at,
      timezone: this.props.timezone,
      durationMinutes: this.props.duration_minutes,
      meetingLink: this.props.meeting_link,
      videoProvider: this.props.video_provider,
      googleEventId: this.props.google_event_id,
      location: this.props.location,
      rating: this.props.rating,
      technicalSkillsRating: this.props.technical_skills_rating,
      communicationRating: this.props.communication_rating,
      experienceRating: this.props.experience_rating,
      cultureFitRating: this.props.culture_fit_rating,
      recommendation: this.props.recommendation,
      feedback: this.props.feedback,
      rescheduleCount: this.props.reschedule_count,
      proposedRescheduleAt: this.props.proposed_reschedule_at,
      rescheduleRequestedAt: this.props.reschedule_requested_at,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
