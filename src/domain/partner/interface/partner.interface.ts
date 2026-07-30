import { PartnerType } from "@/common";

export interface PartnerProps {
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
  created_at: Date;
  updated_at: Date;
}

export interface PartnerData {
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
  createdAt: Date;
  updatedAt: Date;
}

export interface PartnerDashboardData {
  total_referrals: number;
  active_referrals: number;
  earnings: number;
}
