import {
  EventRsvpProps,
  EventRsvpData,
} from "../interface/community.interface";

export class EventRsvp {
  private constructor(private readonly props: EventRsvpProps) {}

  static create(props: {
    event_id: string;
    user_id: string;
    response: EventRsvpProps["response"];
  }): EventRsvp {
    const now = new Date();
    return new EventRsvp({
      event_id: props.event_id,
      user_id: props.user_id,
      response: props.response,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: EventRsvpProps): EventRsvp {
    return new EventRsvp({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get event_id(): string {
    return this.props.event_id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get response(): EventRsvpProps["response"] {
    return this.props.response;
  }

  snapshot(): EventRsvpProps {
    return { ...this.props };
  }

  update(patch: Partial<EventRsvpProps>): EventRsvp {
    return new EventRsvp({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  toData(): EventRsvpData {
    return {
      id: this.props.id ?? "",
      eventId: this.props.event_id,
      userId: this.props.user_id,
      response: this.props.response,
      createdAt: this.props.created_at,
    };
  }
}
