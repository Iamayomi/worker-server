import {
  UserStatus,
  UserRole,
  AccountType,
  RegistrationStatus,
} from "@/common";
import { UserProps, UserData } from "../interface/user.interface";

export class User {
  private constructor(private readonly props: UserProps) {}

  static create(
    props: Omit<
      UserProps,
      "id" | "created_at" | "updated_at" | "total_invited"
    > & {
      total_invited?: number;
    },
  ): User {
    const now = new Date();
    return new User({
      ...props,
      status: props.status || UserStatus.PENDING_VERIFICATION,
      registration_step: props.registration_step || 1,
      registration_status:
        props.registration_status || RegistrationStatus.IN_PROGRESS,
      email_verified: props.email_verified ?? false,
      phone_verified: props.phone_verified ?? false,
      temp_password: props.temp_password ?? false,
      total_invited: props.total_invited ?? 0,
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

  get account_type(): AccountType {
    return this.props.account_type;
  }

  get roles(): UserRole[] {
    return this.props.roles;
  }

  get status(): UserStatus {
    return this.props.status;
  }

  get registration_step(): number {
    return this.props.registration_step;
  }

  get registration_status(): RegistrationStatus {
    return this.props.registration_status;
  }

  get email_verified(): boolean {
    return this.props.email_verified;
  }

  get phone_verified(): boolean {
    return this.props.phone_verified;
  }

  get password_hash(): string | undefined {
    return this.props.password_hash;
  }

  get invited_by(): string | undefined {
    return this.props.invited_by;
  }

  get invited_at(): Date | undefined {
    return this.props.invited_at;
  }

  get total_invited(): number {
    return this.props.total_invited;
  }

  get last_login_at(): Date | undefined {
    return this.props.last_login_at;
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

  toJSON(): UserData {
    return {
      id: this.props.id,
      email: this.props.email,
      accountType: this.props.account_type,
      roles: this.props.roles,
      registrationStep: this.props.registration_step,
      registrationStatus: this.props.registration_status,
      emailVerified: this.props.email_verified,
      phoneVerified: this.props.phone_verified,
      status: this.props.status,
      tempPassword: this.props.temp_password,
      invitedBy: this.props.invited_by,
      invitedAt: this.props.invited_at,
      lastLoginAt: this.props.last_login_at,
      totalInvited: this.props.total_invited,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
