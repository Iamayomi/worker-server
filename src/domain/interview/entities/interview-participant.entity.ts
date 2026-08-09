import { InterviewParty, InterviewRsvpStatus } from "@/common";
import {
  InterviewParticipantProps,
  InterviewParticipantData,
} from "../interface/interview.interface";

export class InterviewParticipant {
  private constructor(private readonly props: InterviewParticipantProps) {}

  static create(
    props: Omit<
      Partial<InterviewParticipantProps>,
      "id" | "created_at" | "updated_at"
    >,
  ): InterviewParticipant {
    const now = new Date();
    return new InterviewParticipant({
      ...props,
      rsvp_status: props.rsvp_status ?? InterviewRsvpStatus.INVITED,
      created_at: now,
      updated_at: now,
    } as InterviewParticipantProps);
  }

  static fromPersistence(
    props: InterviewParticipantProps,
  ): InterviewParticipant {
    return new InterviewParticipant({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get interview_id(): string {
    return this.props.interview_id;
  }

  get party(): InterviewParty {
    return this.props.party;
  }

  get profile_id(): string {
    return this.props.profile_id;
  }

  get rsvp_status(): InterviewRsvpStatus {
    return this.props.rsvp_status;
  }

  get note(): string | undefined {
    return this.props.note;
  }

  get responded_at(): Date | undefined {
    return this.props.responded_at;
  }

  update(patch: Partial<InterviewParticipantProps>): InterviewParticipant {
    return new InterviewParticipant({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): InterviewParticipantProps {
    return { ...this.props };
  }

  toJSON(): InterviewParticipantData {
    return {
      id: this.props.id ?? "",
      interviewId: this.props.interview_id,
      party: this.props.party,
      profileId: this.props.profile_id,
      rsvpStatus: this.props.rsvp_status,
      note: this.props.note,
      respondedAt: this.props.responded_at,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
