import { PartnerType, VerificationStatus } from "@/common";

export interface PartnerProfileProps {
  id?: string;
  user_id: string;
  organization_name: string;
  partner_type?: PartnerType;
  website?: string;
  country?: string;
  description?: string;
  logo_url?: string;
  contact_first_name: string;
  contact_last_name: string;
  phone?: string;
  verification_status?: VerificationStatus;
  created_at: Date;
  updated_at: Date;
}

export interface PartnerProfileData {
  id: string;
  userId: string;
  organizationName: string;
  partnerType?: PartnerType;
  website?: string;
  country?: string;
  description?: string;
  logoUrl?: string;
  contactFirstName: string;
  contactLastName: string;
  phone?: string;
  verificationStatus?: VerificationStatus;
  createdAt: Date;
  updatedAt: Date;
}
