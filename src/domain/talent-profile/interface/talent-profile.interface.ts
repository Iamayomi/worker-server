import { EmploymentType, WorkPreference, ProfileVisibility } from "@/common";

export interface TalentProfileProps {
  id?: string;
  user_id: string;
  first_name: string;
  last_name: string;
  country?: string;
  state_of_residence?: string;
  gender?: string;
  phone?: string;
  professional_title?: string;
  bio?: string;
  years_of_experience?: number;
  employment_type?: EmploymentType;
  work_preference?: WorkPreference;
  skills?: string[];
  resume_url?: string;
  portfolio_url?: string;
  linkedin_url?: string;
  avatar_url?: string;
  visibility?: ProfileVisibility;
  created_at: Date;
  updated_at: Date;
}

export interface TalentProfileData {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  country?: string;
  stateOfResidence?: string;
  gender?: string;
  phone?: string;
  professionalTitle?: string;
  bio?: string;
  yearsOfExperience?: number;
  employmentType?: EmploymentType;
  workPreference?: WorkPreference;
  skills?: string[];
  resumeUrl?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  avatarUrl?: string;
  visibility?: ProfileVisibility;
  createdAt: Date;
  updatedAt: Date;
}

export interface TalentSearchPayload {
  query?: string;
  skills?: string[];
  country?: string;
  employmentType?: EmploymentType;
  workPreference?: WorkPreference;
  minYearsExperience?: number;
  maxYearsExperience?: number;
  page?: number;
  limit?: number;
}

export interface TalentSearchData {
  items: TalentProfileData[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
