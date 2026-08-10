import {
  CommunityCommentProps,
  CommunityCommentData,
} from "../interface/community.interface";
import { CommunityCommentStatus } from "@/common";

export class CommunityComment {
  private constructor(private readonly props: CommunityCommentProps) {}

  static create(props: {
    post_id: string;
    author_id: string;
    content: string;
  }): CommunityComment {
    const now = new Date();
    return new CommunityComment({
      post_id: props.post_id,
      author_id: props.author_id,
      content: props.content,
      status: CommunityCommentStatus.ACTIVE,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: CommunityCommentProps): CommunityComment {
    return new CommunityComment({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get post_id(): string {
    return this.props.post_id;
  }

  get author_id(): string {
    return this.props.author_id;
  }

  snapshot(): CommunityCommentProps {
    return { ...this.props };
  }

  toData(): CommunityCommentData {
    return {
      id: this.props.id ?? "",
      postId: this.props.post_id,
      authorId: this.props.author_id,
      content: this.props.content,
      status: this.props.status,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
