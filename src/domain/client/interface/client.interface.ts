export interface ClientProps {
  id?: string;
  user_id: string;
  company_name?: string;
  industry?: string;
  company_size?: string;
  website?: string;
  country?: string;
  company_description?: string;
  logo_url?: string;
  contact_first_name: string;
  contact_last_name: string;
  phone?: string;
  created_at: Date;
  updated_at: Date;
}

export interface ClientData {
  id: string;
  userId: string;
  companyName?: string;
  industry?: string;
  companySize?: string;
  website?: string;
  country?: string;
  companyDescription?: string;
  logoUrl?: string;
  contactFirstName: string;
  contactLastName: string;
  phone?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClientDashboardData {
  total_jobs: number;
  active_jobs: number;
  total_applicants: number;
  new_applicants_this_week: number;
}
