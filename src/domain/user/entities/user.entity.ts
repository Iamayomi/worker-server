import { UserStatus, UserRole } from "@/common";
import { UserProps, UserResponse } from "../interface/user.interface";

export class User {
  private constructor(private readonly props: UserProps) {}

  static create(
    props: Omit<UserProps, "id" | "created_at" | "updated_at"> & {
      id?: string;
    },
  ): User {
    const now = new Date();
    return new User({
      ...props,
      status: props.status || UserStatus.PENDING_VERIFICATION,
      roles: props.roles || [UserRole.USER],
      is_email_verified: props.is_email_verified ?? false,
      language: props.language || "en",
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: UserProps): User {
    return new User({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get full_name(): string | undefined {
    return this.props.full_name;
  }

  get username(): string | undefined {
    return this.props.username;
  }

  get phone(): string | undefined {
    return this.props.phone;
  }

  get status(): UserStatus {
    return this.props.status;
  }

  get roles(): UserRole[] {
    return this.props.roles;
  }

  get is_email_verified(): boolean {
    return this.props.is_email_verified;
  }

  get password_hash(): string | undefined {
    return this.props.password_hash;
  }

  get provider(): string | undefined {
    return this.props.provider;
  }

  update(patch: Partial<UserProps>): User {
    return new User({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): UserProps {
    return { ...this.props };
  }

  toJSON(): UserResponse {
    return {
      id: this.props.id ?? "",
      email: this.props.email,
      full_name: this.props.full_name,
      username: this.props.username,
      phone: this.props.phone,
      status: this.props.status,
      roles: this.props.roles,
      is_email_verified: this.props.is_email_verified,
      avatar_url: this.props.avatar_url,
      provider: this.props.provider,
      language: this.props.language,
      last_login_at: this.props.last_login_at,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }
}
