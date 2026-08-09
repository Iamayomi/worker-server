import { InterviewEventType } from "@/common";
import {
  InterviewEventProps,
  InterviewEventData,
} from "../interface/interview.interface";

export class InterviewEvent {
  private constructor(private readonly props: InterviewEventProps) {}

  static fromPersistence(props: InterviewEventProps): InterviewEvent {
    return new InterviewEvent({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get interview_id(): string {
    return this.props.interview_id;
  }

  get event_type(): InterviewEventType {
    return this.props.event_type;
  }

  get note(): string | undefined {
    return this.props.note;
  }

  get actor_role(): string | undefined {
    return this.props.actor_role;
  }

  snapshot(): InterviewEventProps {
    return { ...this.props };
  }

  toJSON(): InterviewEventData {
    return {
      id: this.props.id ?? "",
      eventType: this.props.event_type,
      fromStatus: this.props.from_status,
      toStatus: this.props.to_status,
      actorRole: this.props.actor_role,
      note: this.props.note,
      createdAt: this.props.created_at,
    };
  }
}
