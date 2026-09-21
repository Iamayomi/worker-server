import { VerificationStatus } from "@/common";
import type { UserDocumentProps } from "../interface/user-document.interface";
import { UserDocument } from "./user-document.entity";

/**
 * A brand-new, never-submitted document record for a user.
 * Shared by the submission flow so a missing row is created with sane
 * defaults instead of empty/null-branching through the use cases.
 */
export function emptyUserDocument(userId: string): UserDocument {
  const props: UserDocumentProps = {
    user_id: userId,
    verification_status: VerificationStatus.UNVERIFIED,
    verification_type: null,
    document_urls: [],
    document_types: [],
    verification_notes: null,
    submitted_at: null,
    reviewed_at: null,
    reviewed_by: null,
  };
  return UserDocument.create(props);
}
