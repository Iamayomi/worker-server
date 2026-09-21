import type {
  DocumentType,
  VerificationStatus,
  VerificationType,
} from "@/common";

export interface UserDocumentProps {
  id?: string;
  user_id: string;
  verification_status: VerificationStatus;
  verification_type: VerificationType | null;
  document_urls: string[];
  document_types: DocumentType[];
  verification_notes: string | null;
  submitted_at: Date | null;
  reviewed_at: Date | null;
  reviewed_by: string | null;
  created_at?: Date;
  updated_at?: Date;
}
