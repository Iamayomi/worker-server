import {
  ApplicationStatus,
  EmploymentType,
  WorkPreference,
  ProfileVisibility,
} from "@/common";

export interface ApplicationProps {
  id?: string;
  job_id: string;
  talent_profile_id: string;
  status: ApplicationStatus;
  cover_letter?: string;
  proposed_rate?: number;
  currency?: string;
  client_note?: string;
  rejection_reason?: string;
  created_at: Date;
  updated_at: Date;
}

export interface ApplicationEventProps {
  id?: string;
  application_id: string;
  from_status?: string;
  to_status: string;
  actor_id?: string;
  actor_role?: string;
  note?: string;
  created_at: Date;
}

export interface ApplicationData {
  id: string;
  jobId: string;
  talentId: string;
  status: ApplicationStatus;
  coverLetter?: string;
  proposedRate?: number;
  currency?: string;
  clientNote?: string;
  rejectionReason?: string;
  talent?: TalentApplicationSummary;
  job?: JobApplicationSummary;
  events?: ApplicationEventData[];
  createdAt: Date;
  updatedAt: Date;
}

export interface TalentApplicationSummary {
  id: string;
  firstName: string;
  lastName: string;
  professionalTitle?: string;
  country?: string;
  skills?: string[];
  yearsOfExperience?: number;
  avatarUrl?: string;
  resumeUrl?: string;
  visibility: ProfileVisibility;
}

export interface JobApplicationSummary {
  id: string;
  title: string;
  companyName: string;
  employmentType: EmploymentType;
  workPreference: WorkPreference;
  location: string;
  status: string;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
}

export interface ApplicationEventData {
  id: string;
  fromStatus?: string;
  toStatus: string;
  actorRole?: string;
  note?: string;
  createdAt: Date;
}

export interface ListApplicationsData {
  applications: ApplicationData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApplyJobData {
  application: ApplicationData;
  account_created: boolean;
  requires_verification: boolean;
  otp_reference?: string;
}
