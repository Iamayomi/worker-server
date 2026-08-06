import { AccountLinkType } from "@/common";
import {
  AccountLinkProps,
  AccountLinkData,
} from "../interface/duplicate.interface";

export class AccountLink {
  private constructor(private readonly props: AccountLinkProps) {}

  static create(props: {
    user_id: string;
    link_type: AccountLinkType;
    link_value: string;
  }): AccountLink {
    const now = new Date();
    return new AccountLink({
      ...props,
      first_seen_at: now,
      last_seen_at: now,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: AccountLinkProps): AccountLink {
    return new AccountLink({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get link_type(): AccountLinkType {
    return this.props.link_type;
  }

  get link_value(): string {
    return this.props.link_value;
  }

  update(patch: Partial<AccountLinkProps>): AccountLink {
    return new AccountLink({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): AccountLinkProps {
    return { ...this.props };
  }

  toJSON(): AccountLinkData {
    return {
      id: this.props.id,
      user_id: this.props.user_id,
      link_type: this.props.link_type,
      link_value: this.props.link_value,
      first_seen_at: this.props.first_seen_at,
      last_seen_at: this.props.last_seen_at,
      created_at: this.props.created_at,
    };
  }
}
