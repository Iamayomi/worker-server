import {
  CommunityPostProps,
  CommunityPostData,
} from "../interface/community.interface";

export class CommunityPost {
  private constructor(private readonly props: CommunityPostProps) {}

  static create(
    props: Omit<
      CommunityPostProps,
      "id" | "like_count" | "comment_count" | "created_at" | "updated_at"
    >,
  ): CommunityPost {
    const now = new Date();
    return new CommunityPost({
      ...props,
      like_count: 0,
      comment_count: 0,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: CommunityPostProps): CommunityPost {
    return new CommunityPost({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get community_id(): string {
    return this.props.community_id;
  }

  get author_id(): string {
    return this.props.author_id;
  }

  get status(): CommunityPostProps["status"] {
    return this.props.status;
  }

  snapshot(): CommunityPostProps {
    return { ...this.props };
  }

  update(patch: Partial<CommunityPostProps>): CommunityPost {
    return new CommunityPost({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  toData(): CommunityPostData {
    return {
      id: this.props.id ?? "",
      communityId: this.props.community_id,
      authorId: this.props.author_id,
      content: this.props.content,
      mediaUrls: this.props.media_urls,
      isMemberPost: this.props.is_member_post,
      status: this.props.status,
      likeCount: this.props.like_count,
      commentCount: this.props.comment_count,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
