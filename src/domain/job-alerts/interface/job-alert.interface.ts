export interface JobAlertProps {
  id?: string;
  user_id: string;
  role?: string | null;
  location?: string | null;
  country?: string | null;
  salary_min?: number | null;
  currency?: string | null;
  skills: string[];
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface JobAlertData {
  id: string;
  role: string | null;
  location: string | null;
  country: string | null;
  salaryMin: number | null;
  currency: string | null;
  skills: string[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateJobAlertInput {
  user_id: string;
  role?: string | null;
  location?: string | null;
  country?: string | null;
  salary_min?: number | null;
  currency?: string | null;
  skills?: string[];
  active?: boolean;
}

export interface UpdateJobAlertInput {
  role?: string | null;
  location?: string | null;
  country?: string | null;
  salary_min?: number | null;
  currency?: string | null;
  skills?: string[];
  active?: boolean;
}

export interface ListJobAlertsData {
  alerts: JobAlertData[];
}

export interface JobAlertMutationData {
  id: string;
  active: boolean;
}
