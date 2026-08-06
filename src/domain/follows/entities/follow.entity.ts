import { FollowData, FollowProps } from "../interface/follows.interface";

export class Follow {
  private constructor(private readonly props: FollowProps) {}

  static create(props: { follower_id: string; followed_id: string }): Follow {
    const now = new Date();
    return new Follow({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: FollowProps): Follow {
    return new Follow({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get follower_id(): string {
    return this.props.follower_id;
  }

  get followed_id(): string {
    return this.props.followed_id;
  }

  snapshot(): FollowProps {
    return { ...this.props };
  }

  toData(): FollowData {
    return {
      id: this.props.id ?? "",
      follower_id: this.props.follower_id,
      followed_id: this.props.followed_id,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }
}
