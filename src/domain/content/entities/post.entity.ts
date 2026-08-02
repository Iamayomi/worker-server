import { PostStatus } from "@/common";
import { PostProps, PostData } from "../interface/post.interface";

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
    return new Post({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get slug(): string {
    return this.props.slug;
  }

  get status(): PostStatus {
    return this.props.status;
  }

  update(patch: Partial<PostProps>): Post {
    return new Post({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): PostProps {
    return { ...this.props };
  }

  toJSON(): PostData {
    return {
      id: this.props.id ?? "",
      title: this.props.title,
      slug: this.props.slug,
      excerpt: this.props.excerpt,
      content: this.props.content,
      coverImage: this.props.cover_image,
      category: this.props.category,
      tags: this.props.tags,
      status: this.props.status,
      authorId: this.props.author_id,
      publishedAt: this.props.published_at,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
