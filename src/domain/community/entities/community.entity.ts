import {
  CommunityProps,
  CommunityData,
} from "../interfaces/community.interface";

export class Community {
  private constructor(private readonly props: CommunityProps) {}

  static create(
    props: Omit<CommunityProps, "id" | "created_at" | "updated_at">,
  ): Community {
    const now = new Date();
    return new Community({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: CommunityProps): Community {
    return new Community(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }
  get createdBy(): string {
    return this.props.created_by;
  }
  get name(): string {
    return this.props.name;
  }
  get description(): string | undefined {
    return this.props.description;
  }
  get coverImage(): string | undefined {
    return this.props.cover_image;
  }
  get isPublic(): boolean {
    return this.props.is_public;
  }
  get createdAt(): Date {
    return this.props.created_at!;
  }
  get updatedAt(): Date {
    return this.props.updated_at!;
  }

  update(
    patch: Partial<
      Pick<CommunityProps, "name" | "description" | "cover_image" | "is_public">
    >,
  ): Community {
    return new Community({ ...this.props, ...patch, updated_at: new Date() });
  }

  snapshot(): CommunityProps {
    return { ...this.props };
  }

  toJSON(): CommunityData {
    return {
      id: this.props.id,
      createdBy: this.props.created_by,
      name: this.props.name,
      description: this.props.description,
      coverImage: this.props.cover_image,
      isPublic: this.props.is_public,
      memberCount: this.props.member_count,
      createdAt: this.props.created_at!,
      updatedAt: this.props.updated_at!,
    };
  }
}
