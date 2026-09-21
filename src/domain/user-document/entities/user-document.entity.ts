import { DocumentType, VerificationStatus, VerificationType } from "@/common";
import type { UserDocumentProps } from "../interface/user-document.interface";

/**
 * UserDocument domain entity.
 * Immutable value object holding only the document-verification gate (the
 * free step that must pass before a badge can be purchased). Badge state
 * lives in its own UserBadge entity. All transitions are explicit methods so
 * the state machine stays in one place.
 */
export class UserDocument {
  private constructor(private readonly props: UserDocumentProps) {}

  static create(props: UserDocumentProps): UserDocument {
    return new UserDocument({ ...props });
  }

  static fromPersistence(props: UserDocumentProps): UserDocument {
    return new UserDocument({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get verification_status(): VerificationStatus {
    return this.props.verification_status;
  }

  get verification_type(): VerificationType | null {
    return this.props.verification_type;
  }

  get document_urls(): string[] {
    return this.props.document_urls;
  }

  get document_types(): DocumentType[] {
    return this.props.document_types;
  }

  get verification_notes(): string | null {
    return this.props.verification_notes;
  }

  get submitted_at(): Date | null {
    return this.props.submitted_at;
  }

  get reviewed_at(): Date | null {
    return this.props.reviewed_at;
  }

  get reviewed_by(): string | null {
    return this.props.reviewed_by;
  }

  isDocumentVerified(): boolean {
    return this.props.verification_status === VerificationStatus.VERIFIED;
  }

  submitDocuments(
    docs: string[],
    types: DocumentType[],
    type: VerificationType,
  ): UserDocument {
    return this.update({
      verification_status: VerificationStatus.PENDING,
      verification_type: type,
      document_urls: docs,
      document_types: types,
      verification_notes: null,
      submitted_at: new Date(),
      reviewed_at: null,
      reviewed_by: null,
    });
  }

  approve(reviewerId: string, note?: string | null): UserDocument {
    return this.update({
      verification_status: VerificationStatus.VERIFIED,
      verification_notes: note ?? null,
      reviewed_at: new Date(),
      reviewed_by: reviewerId,
    });
  }

  reject(reviewerId: string, note?: string | null): UserDocument {
    return this.update({
      verification_status: VerificationStatus.REJECTED,
      verification_notes: note ?? null,
      reviewed_at: new Date(),
      reviewed_by: reviewerId,
    });
  }

  update(patch: Partial<UserDocumentProps>): UserDocument {
    return new UserDocument({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): UserDocumentProps {
    return { ...this.props };
  }
}
