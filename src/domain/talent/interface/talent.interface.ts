import { EmploymentType, WorkPreference } from "@/common";

export interface TalentProps {
  id?: string;
  user_id: string;
  first_name: string;
  last_name: string;
  country?: string;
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
  github_url?: string;
  avatar_url?: string;
  languages?: string[];
  availability_status?: string;
  created_at: Date;
  updated_at: Date;
}

export interface TalentData {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  country?: string;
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
  githubUrl?: string;
  avatarUrl?: string;
  languages?: string[];
  availabilityStatus?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TalentDashboardData {
  profile_completeness: number;
  profile_views: number;
  applications_sent: number;
  saved_jobs: number;
}
