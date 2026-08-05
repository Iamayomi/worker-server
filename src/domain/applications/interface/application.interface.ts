import {
  ApplicationStatus,
  EmploymentType,
  WorkPreference,
  ProfileVisibility,
  AccountType,
} from "@/common";
import {
  StatusCountEntry,
  DailyActivityEntry,
} from "../../jobs/interface/job.interface";

export interface ApplicationProps {
  id?: string;
  job_id: string;
  talent_profile_id: string;
  status: ApplicationStatus;
  applicant_name: string;
  applicant_email: string;
  applicant_phone?: string;
  years_of_experience?: number;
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
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  yearsOfExperience?: number;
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

export interface ListAllApplicationsData {
  applications: {
    id: string;
    jobId: string;
    jobTitle: string;
    companyName: string | null;
    clientEmail: string | null;
    talentProfileId: string;
    applicantEmail: string | null;
    applicantAccountType: AccountType | null;
    status: ApplicationStatus;
    proposedRate: string | null;
    currency: string | null;
    createdAt: Date;
  }[];
  stats: {
    total: number;
    byStatus: Record<string, number>;
    byAccountType: Record<string, number>;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApplyJobData {
  application: ApplicationData;
  account_created?: boolean;
  otp_reference?: string;
}

export interface ApplicationAnalyticsData {
  total_applications: number;
  applications_by_status: StatusCountEntry[];
  applications_chart: DailyActivityEntry[];
}
