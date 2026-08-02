import { EmploymentType, WorkPreference, JobStatus } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface JobProps {
  id?: string;
  client_id: string;
  title: string;
  description: string;
  category?: string;
  employment_type: EmploymentType;
  work_preference: WorkPreference;
  location: string;
  country?: string;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  skills_required: string[];
  experience_required?: string;
  status: JobStatus;
  expires_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface JobData {
  id: string;
  clientProfileId: string;
  companyName?: string;
  title: string;
  description: string;
  category?: string;
  employmentType: EmploymentType;
  workPreference: WorkPreference;
  location: string;
  country?: string;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
  skillsRequired: string[];
  experienceRequired?: string;
  status: JobStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  matchScore?: number;
  matchLabel?: "Perfect Match" | "Solid Match";
}

export interface ListJobsData {
  jobs: JobData[];
  pagination: PaginationMeta;
}

export interface StatusCountEntry {
  status: string;
  count: number;
}

export interface DailyActivityEntry {
  date: string;
  count: number;
}

export interface JobAnalyticsData {
  total_jobs: number;
  jobs_by_status: StatusCountEntry[];
  total_applications: number;
  applications_by_status: StatusCountEntry[];
  applications_chart: DailyActivityEntry[];
}

export interface CreateJobData extends JobData {
  account_created?: boolean;
  requires_verification?: boolean;
  otp_reference?: string;
}
