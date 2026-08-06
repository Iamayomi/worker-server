import { AnalyticsEventType, AnalyticsTargetType } from "@/common";
import {
  AnalyticsEventProps,
  AnalyticsEventData,
} from "../interface/analytics.interface";

export class AnalyticsEvent {
  private constructor(public readonly props: AnalyticsEventProps) {}

  static create(
    input: Pick<
      AnalyticsEventProps,
      "event_type" | "target_type" | "target_id"
    > &
      Partial<
        Pick<
          AnalyticsEventProps,
          "actor_type" | "actor_id" | "ip_address" | "user_agent"
        >
      >,
  ): AnalyticsEvent {
    const now = new Date();
    return new AnalyticsEvent({
      ...input,
      actor_type: input.actor_type ?? null,
      actor_id: input.actor_id ?? null,
      ip_address: input.ip_address ?? null,
      user_agent: input.user_agent ?? null,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: AnalyticsEventProps): AnalyticsEvent {
    return new AnalyticsEvent({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get event_type(): AnalyticsEventType {
    return this.props.event_type;
  }

  get target_type(): AnalyticsTargetType {
    return this.props.target_type;
  }

  get target_id(): string {
    return this.props.target_id;
  }

  snapshot(): AnalyticsEventProps {
    return { ...this.props };
  }

  toJSON(): AnalyticsEventData {
    return {
      id: this.props.id,
      event_type: this.props.event_type,
      target_type: this.props.target_type,
      target_id: this.props.target_id,
      actor_type: this.props.actor_type ?? null,
      actor_id: this.props.actor_id ?? null,
      ip_address: this.props.ip_address ?? null,
      user_agent: this.props.user_agent ?? null,
      created_at: this.props.created_at,
    };
  }
}
