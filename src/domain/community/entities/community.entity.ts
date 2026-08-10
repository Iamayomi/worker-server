import {
  CommunityProps,
  CommunityData,
} from "../interface/community.interface";

export class Community {
  private constructor(private readonly props: CommunityProps) {}

  static create(
    props: Omit<
      CommunityProps,
      "id" | "member_count" | "created_at" | "updated_at"
    >,
  ): Community {
    const now = new Date();
    return new Community({
      ...props,
      member_count: 0,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: CommunityProps): Community {
    return new Community({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get status(): CommunityProps["status"] {
    return this.props.status;
  }

  get visibility(): CommunityProps["visibility"] {
    return this.props.visibility;
  }

  get owner_id(): string {
    return this.props.owner_id;
  }

  get snapshot(): CommunityProps {
    return { ...this.props };
  }

  update(patch: Partial<CommunityProps>): Community {
    return new Community({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshotProps(): CommunityProps {
    return { ...this.props };
  }

  toData(): CommunityData {
    return {
      id: this.props.id ?? "",
      name: this.props.name,
      description: this.props.description,
      coverImage: this.props.cover_image,
      visibility: this.props.visibility,
      postPolicy: this.props.post_policy,
      status: this.props.status,
      ownerId: this.props.owner_id,
      memberCount: this.props.member_count,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
