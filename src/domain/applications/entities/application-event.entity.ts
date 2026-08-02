import {
  ApplicationEventProps,
  ApplicationEventData,
} from "../interface/application.interface";

export class ApplicationEvent {
  private constructor(private readonly props: ApplicationEventProps) {}

  static fromPersistence(props: ApplicationEventProps): ApplicationEvent {
    return new ApplicationEvent({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get application_id(): string {
    return this.props.application_id;
  }

  get to_status(): string {
    return this.props.to_status;
  }

  get note(): string | undefined {
    return this.props.note;
  }

  get actor_role(): string | undefined {
    return this.props.actor_role;
  }

  snapshot(): ApplicationEventProps {
    return { ...this.props };
  }

  toJSON(): ApplicationEventData {
    return {
      id: this.props.id ?? "",
      fromStatus: this.props.from_status,
      toStatus: this.props.to_status,
      actorRole: this.props.actor_role,
      note: this.props.note,
      createdAt: this.props.created_at,
    };
  }
}
