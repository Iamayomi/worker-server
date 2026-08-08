export interface EducationProps {
  id?: string;
  talent_id: string;
  institution: string;
  degree: string;
  field_of_study?: string;
  start_date: Date;
  end_date?: Date;
  is_current: boolean;
  grade?: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
}

export interface EducationData {
  id: string;
  talentId: string;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  startDate: Date;
  endDate?: Date;
  isCurrent: boolean;
  grade?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListEducationsData {
  items: EducationData[];
}
