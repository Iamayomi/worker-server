import { PostProps, PostData } from "../interfaces/community.interface";

export class Post {
  private constructor(private readonly props: PostProps) {}

  static create(
    props: Omit<PostProps, "id" | "created_at" | "updated_at">,
  ): Post {
    const now = new Date();
    return new Post({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: PostProps): Post {
    return new Post(props);
  }

  get id(): string | undefined { return this.props.id; }
  get communityId(): string { return this.props.community_id; }
  get authorId(): string { return this.props.author_id; }
  get title(): string { return this.props.title; }
  get content(): string { return this.props.content; }
  get mediaUrls(): string[] | undefined { return this.props.media_urls; }
  get createdAt(): Date { return this.props.created_at!; }
  get updatedAt(): Date { return this.props.updated_at!; }

  update(patch: Partial<Pick<PostProps, "title" | "content" | "media_urls">>): Post {
    return new Post({ ...this.props, ...patch, updated_at: new Date() });
  }

  snapshot(): PostProps {
    return { ...this.props };
  }

  toJSON(): PostData {
    return {
      id: this.props.id!,
      communityId: this.props.community_id,
      authorId: this.props.author_id,
      title: this.props.title,
      content: this.props.content,
      mediaUrls: this.props.media_urls,
      commentCount: this.props.comment_count,
      createdAt: this.props.created_at!,
      updatedAt: this.props.updated_at!,
    };
  }
}
