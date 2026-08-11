import { ContentStatus } from "@/common";
import { ArticleProps, ArticleData } from "../interface/article.interface";

export class Article {
  private constructor(private readonly props: ArticleProps) {}

  static create(
    props: Omit<ArticleProps, "id" | "created_at" | "updated_at">,
  ): Article {
    const now = new Date();
    return new Article({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: ArticleProps): Article {
    return new Article({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get slug(): string {
    return this.props.slug;
  }

  get status(): ContentStatus {
    return this.props.status;
  }

  update(patch: Partial<ArticleProps>): Article {
    return new Article({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): ArticleProps {
    return { ...this.props };
  }

  toJSON(): ArticleData {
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
