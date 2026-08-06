import { UserBlockProps, BlockData } from "../interface/safety.interface";

export class UserBlock {
  private constructor(private readonly props: UserBlockProps) {}

  static create(props: {
    blocker_id: string;
    blocked_id: string;
    reason?: string;
  }): UserBlock {
    const now = new Date();
    return new UserBlock({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: UserBlockProps): UserBlock {
    return new UserBlock({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get blocker_id(): string {
    return this.props.blocker_id;
  }

  get blocked_id(): string {
    return this.props.blocked_id;
  }

  get reason(): string | undefined {
    return this.props.reason;
  }

  snapshot(): UserBlockProps {
    return { ...this.props };
  }

  toJSON(): BlockData {
    return {
      id: this.props.id,
      blocker_id: this.props.blocker_id,
      blocker_email: this.props.blocker_email,
      blocked_id: this.props.blocked_id,
      blocked_email: this.props.blocked_email,
      reason: this.props.reason,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }
}
