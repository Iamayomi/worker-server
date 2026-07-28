import { VerificationStatus } from "@/common";

export interface ClientProfileProps {
  id?: string;
  user_id: string;
  company_name: string;
  industry?: string;
  company_size?: string;
  website?: string;
  country?: string;
  company_description?: string;
  logo_url?: string;
  contact_first_name: string;
  contact_last_name: string;
  phone?: string;
  verification_status?: VerificationStatus;
  created_at: Date;
  updated_at: Date;
}

export interface ClientProfileData {
  id: string;
  userId: string;
  companyName: string;
  industry?: string;
  companySize?: string;
  website?: string;
  country?: string;
  companyDescription?: string;
  logoUrl?: string;
  contactFirstName: string;
  contactLastName: string;
  phone?: string;
  verificationStatus?: VerificationStatus;
  createdAt: Date;
  updatedAt: Date;
}
