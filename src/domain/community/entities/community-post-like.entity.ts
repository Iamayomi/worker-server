import { CommunityPostLikeProps } from "../interface/community.interface";

export class CommunityPostLike {
  private constructor(private readonly props: CommunityPostLikeProps) {}

  static create(props: {
    post_id: string;
    user_id: string;
  }): CommunityPostLike {
    return new CommunityPostLike({
      post_id: props.post_id,
      user_id: props.user_id,
      created_at: new Date(),
    });
  }

  static fromPersistence(props: CommunityPostLikeProps): CommunityPostLike {
    return new CommunityPostLike({ ...props });
  }

  get post_id(): string {
    return this.props.post_id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  snapshot(): CommunityPostLikeProps {
    return { ...this.props };
  }

  toData(): { id: string; postId: string; userId: string; createdAt: Date } {
    return {
      id: this.props.id ?? "",
      postId: this.props.post_id,
      userId: this.props.user_id,
      createdAt: this.props.created_at,
    };
  }
}
