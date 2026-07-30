import { EmploymentType, WorkPreference, JobStatus, Currency } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface JobProps {
  id?: string;
  client_id: string;
  title: string;
  description: string;
  employment_type: EmploymentType;
  work_preference: WorkPreference;
  location: string;
  salary_min?: number;
  salary_max?: number;
  currency?: Currency;
  skills_required: string[];
  experience_required?: string;
  status: JobStatus;
  expires_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface JobData {
  id: string;
  clientId: string;
  title: string;
  description: string;
  employmentType: EmploymentType;
  workPreference: WorkPreference;
  location: string;
  salaryMin?: number;
  salaryMax?: number;
  currency?: Currency;
  skillsRequired: string[];
  experienceRequired?: string;
  status: JobStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListJobsData {
  jobs: JobData[];
  pagination: PaginationMeta;
}

export interface RecommendJobsData {
  jobs: JobData[];
  pagination: PaginationMeta;
}
