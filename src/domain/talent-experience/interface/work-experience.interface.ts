export interface WorkExperienceProps {
  id?: string;
  talent_id: string;
  company_name: string;
  role: string;
  description?: string;
  start_date: Date;
  end_date?: Date;
  is_current: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface WorkExperienceData {
  id: string;
  talentId: string;
  companyName: string;
  role: string;
  description?: string;
  startDate: Date;
  endDate?: Date;
  isCurrent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListWorkExperiencesData {
  items: WorkExperienceData[];
}
