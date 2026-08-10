import {
  CommunityMemberProps,
  CommunityMemberData,
} from "../interface/community.interface";
import { CommunityRole, CommunityMemberStatus } from "@/common";

export class CommunityMember {
  private constructor(private readonly props: CommunityMemberProps) {}

  static create(props: {
    community_id: string;
    user_id: string;
    role?: CommunityMemberProps["role"];
    status?: CommunityMemberProps["status"];
  }): CommunityMember {
    const now = new Date();
    return new CommunityMember({
      community_id: props.community_id,
      user_id: props.user_id,
      role: props.role ?? CommunityRole.MEMBER,
      status: props.status ?? CommunityMemberStatus.ACTIVE,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: CommunityMemberProps): CommunityMember {
    return new CommunityMember({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get community_id(): string {
    return this.props.community_id;
  }

  get role(): CommunityMemberProps["role"] {
    return this.props.role;
  }

  get status(): CommunityMemberProps["status"] {
    return this.props.status;
  }

  snapshot(): CommunityMemberProps {
    return { ...this.props };
  }

  update(patch: Partial<CommunityMemberProps>): CommunityMember {
    return new CommunityMember({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  toData(): CommunityMemberData {
    return {
      id: this.props.id ?? "",
      communityId: this.props.community_id,
      userId: this.props.user_id,
      role: this.props.role,
      status: this.props.status,
      joinedAt: this.props.created_at,
    };
  }
}
