import { ContentStatus } from "@/common";
import { PageProps, PageData } from "../interface/page.interface";

export class Page {
  private constructor(private readonly props: PageProps) {}

  static create(
    props: Omit<PageProps, "id" | "created_at" | "updated_at">,
  ): Page {
    const now = new Date();
    return new Page({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: PageProps): Page {
    return new Page({ ...props });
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

  update(patch: Partial<PageProps>): Page {
    return new Page({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): PageProps {
    return { ...this.props };
  }

  toJSON(): PageData {
    return {
      id: this.props.id ?? "",
      slug: this.props.slug,
      title: this.props.title,
      heroTitle: this.props.hero_title,
      heroSubtitle: this.props.hero_subtitle,
      heroImage: this.props.hero_image,
      sections: this.props.sections,
      status: this.props.status,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
