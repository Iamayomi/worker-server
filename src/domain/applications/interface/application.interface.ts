import { ApplicationStatus, Currency } from "@/common";

export interface ApplicationProps {
  id?: string;
  job_id: string;
  talent_id: string;
  status: ApplicationStatus;
  cover_letter?: string;
  proposed_rate?: number;
  currency?: Currency;
  created_at: Date;
  updated_at: Date;
}

export interface ApplicationData {
  id: string;
  jobId: string;
  talentId: string;
  status: ApplicationStatus;
  coverLetter?: string;
  proposedRate?: number;
  currency?: Currency;
  createdAt: Date;
  updatedAt: Date;
}
