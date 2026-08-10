import {
  CommunityEventProps,
  CommunityEventData,
} from "../interface/community.interface";
import { CommunityEventStatus, EventRsvpStatus } from "@/common";

export class CommunityEvent {
  private constructor(private readonly props: CommunityEventProps) {}

  static create(
    props: Omit<
      CommunityEventProps,
      | "id"
      | "status"
      | "going_count"
      | "interested_count"
      | "reminder_sent_at"
      | "created_at"
      | "updated_at"
    > & { status?: CommunityEventProps["status"] },
  ): CommunityEvent {
    const now = new Date();
    return new CommunityEvent({
      ...props,
      status: props.status ?? CommunityEventStatus.PUBLISHED,
      going_count: 0,
      interested_count: 0,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: CommunityEventProps): CommunityEvent {
    return new CommunityEvent({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get community_id(): string {
    return this.props.community_id;
  }

  get organizer_id(): string {
    return this.props.organizer_id;
  }

  get status(): CommunityEventProps["status"] {
    return this.props.status;
  }

  get starts_at(): Date {
    return this.props.starts_at;
  }

  get max_attendees(): number | undefined {
    return this.props.max_attendees;
  }

  get going_count(): number {
    return this.props.going_count;
  }

  snapshot(): CommunityEventProps {
    return { ...this.props };
  }

  update(patch: Partial<CommunityEventProps>): CommunityEvent {
    return new CommunityEvent({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  updateRsvpCounts(
    prevResponse: EventRsvpStatus | undefined,
    nextResponse: EventRsvpStatus,
  ): CommunityEvent {
    let going = this.props.going_count;
    let interested = this.props.interested_count;

    if (
      nextResponse === EventRsvpStatus.GOING &&
      prevResponse !== EventRsvpStatus.GOING
    ) {
      going = Math.max(0, going + 1);
    }
    if (
      nextResponse === EventRsvpStatus.INTERESTED &&
      prevResponse !== EventRsvpStatus.INTERESTED
    ) {
      interested = Math.max(0, interested + 1);
    }
    if (
      prevResponse === EventRsvpStatus.GOING &&
      nextResponse !== EventRsvpStatus.GOING
    ) {
      going = Math.max(0, going - 1);
    }
    if (
      prevResponse === EventRsvpStatus.INTERESTED &&
      nextResponse !== EventRsvpStatus.INTERESTED
    ) {
      interested = Math.max(0, interested - 1);
    }

    return this.update({ going_count: going, interested_count: interested });
  }

  toData(): CommunityEventData {
    return {
      id: this.props.id ?? "",
      communityId: this.props.community_id,
      organizerId: this.props.organizer_id,
      title: this.props.title,
      description: this.props.description,
      eventType: this.props.event_type,
      location: this.props.location,
      meetLink: this.props.meet_link,
      startsAt: this.props.starts_at,
      endsAt: this.props.ends_at,
      maxAttendees: this.props.max_attendees,
      status: this.props.status,
      goingCount: this.props.going_count,
      interestedCount: this.props.interested_count,
      reminderSentAt: this.props.reminder_sent_at,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
