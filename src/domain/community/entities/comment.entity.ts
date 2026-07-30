import { CommentProps, CommentData } from "../interfaces/community.interface";

export class Comment {
  private constructor(private readonly props: CommentProps) {}

  static create(props: Omit<CommentProps, "id" | "created_at">): Comment {
    const now = new Date();
    return new Comment({
      ...props,
      created_at: now,
    });
  }

  static fromPersistence(props: CommentProps): Comment {
    return new Comment(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }
  get postId(): string {
    return this.props.post_id;
  }
  get authorId(): string {
    return this.props.author_id;
  }
  get content(): string {
    return this.props.content;
  }
  get createdAt(): Date {
    return this.props.created_at;
  }

  update(patch: Partial<Pick<CommentProps, "content">>): Comment {
    return new Comment({ ...this.props, ...patch });
  }

  snapshot(): CommentProps {
    return { ...this.props };
  }

  toJSON(): CommentData {
    return {
      id: this.props.id,
      postId: this.props.post_id,
      authorId: this.props.author_id,
      content: this.props.content,
      createdAt: this.props.created_at,
    };
  }
}
