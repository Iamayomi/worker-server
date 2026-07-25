import { OtpType, OtpStatus } from "@/common";
import { OtpProps, OtpResponse } from "../interface/otp.interface";

export class Otp {
  private constructor(private readonly props: OtpProps) {}

  static create(
    props: Omit<
      OtpProps,
      "id" | "created_at" | "updated_at" | "status" | "attempts" | "maxAttempts"
    > & {
      id?: string;
      status?: OtpStatus;
      attempts?: number;
      maxAttempts?: number;
    },
  ): Otp {
    const now = new Date();
    return new Otp({
      ...props,
      status: props.status || OtpStatus.PENDING,
      attempts: props.attempts || 0,
      maxAttempts: props.maxAttempts || 3,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: OtpProps): Otp {
    return new Otp({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get reference(): string {
    return this.props.reference;
  }

  get otp(): string {
    return this.props.otp;
  }

  get userId(): string {
    return this.props.userId;
  }

  get email(): string {
    return this.props.email;
  }

  get type(): OtpType {
    return this.props.type;
  }

  get status(): OtpStatus {
    return this.props.status;
  }

  get attempts(): number {
    return this.props.attempts;
  }

  get maxAttempts(): number {
    return this.props.maxAttempts;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  isExpired(): boolean {
    return new Date() > this.props.expiresAt;
  }

  canAttempt(): boolean {
    return (
      this.props.status === OtpStatus.PENDING &&
      !this.isExpired() &&
      this.props.attempts < this.props.maxAttempts
    );
  }

  incrementAttempts(): Otp {
    const newAttempts = this.props.attempts + 1;
    const newStatus =
      newAttempts >= this.props.maxAttempts
        ? OtpStatus.FAILED
        : this.props.status;
    return new Otp({
      ...this.props,
      attempts: newAttempts,
      status: newStatus,
      updated_at: new Date(),
    });
  }

  markVerified(): Otp {
    return new Otp({
      ...this.props,
      status: OtpStatus.VERIFIED,
      verifiedAt: new Date(),
      updated_at: new Date(),
    });
  }

  snapshot(): OtpProps {
    return { ...this.props };
  }

  toJSON(): OtpResponse {
    return {
      id: this.props.id ?? "",
      reference: this.props.reference,
      userId: this.props.userId,
      email: this.props.email,
      type: this.props.type,
      status: this.props.status,
      attempts: this.props.attempts,
      maxAttempts: this.props.maxAttempts,
      expiresAt: this.props.expiresAt,
      verifiedAt: this.props.verifiedAt,
      created_at: this.props.created_at,
      updated_at: this.props.updated_at,
    };
  }
}
