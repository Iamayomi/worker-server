import {
  ApplicationType,
  EmploymentType,
  WorkPreference,
  JobStatus,
  BadgeTier,
} from "@/common";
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
  cost?: number;
  skills_required: string[];
  experience_required?: string;
  status: JobStatus;
  application_type: ApplicationType;
  application_email?: string;
  application_external_url?: string;
  expires_at: Date;
  is_boosted?: boolean;
  boosted_until?: Date | null;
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
  cost?: number;
  skillsRequired: string[];
  experienceRequired?: string;
  status: JobStatus;
  applicationType: ApplicationType;
  applicationEmail?: string;
  applicationExternalUrl?: string;
  expiresAt: Date;
  isBoosted?: boolean;
  boostedUntil?: Date | null;
  badgeTier?: BadgeTier;
  badgeExpiresAt?: string | null;
  createdAt: Date;
  updatedAt: Date;
  matchScore?: number;
  matchLabel?: "Perfect Match" | "Solid Match";
}

export interface ListJobsData {
  jobs: JobData[];
  pagination: PaginationMeta;
}

export interface JobAdminRow {
  id: string;
  clientProfileId: string;
  companyName: string | null;
  clientEmail: string | null;
  title: string;
  category: string | null;
  employmentType: EmploymentType;
  workPreference: WorkPreference;
  location: string;
  country: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  status: JobStatus;
  expiresAt: Date;
  createdAt: Date;
  applicationsCount: number;
}

export interface ListAllJobsData {
  jobs: JobAdminRow[];
  pagination: PaginationMeta;
}

export interface AdminJobDetailData extends JobData {
  clientEmail: string | null;
  applicationsCount: number;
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
  jobs_chart?: DailyActivityEntry[];
}

export interface CreateJobData extends JobData {
  account_created?: boolean;
  requires_verification?: boolean;
  otp_reference?: string;
}
