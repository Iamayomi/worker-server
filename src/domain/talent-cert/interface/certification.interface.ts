export interface CertificationProps {
  id?: string;
  talent_id: string;
  name: string;
  issuer: string;
  issue_date: Date;
  expiry_date?: Date;
  credential_url?: string;
  credential_id?: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
}

export interface CertificationData {
  id: string;
  talentId: string;
  name: string;
  issuer: string;
  issueDate: Date;
  expiryDate?: Date;
  credentialUrl?: string;
  credentialId?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListCertificationsData {
  items: CertificationData[];
}
