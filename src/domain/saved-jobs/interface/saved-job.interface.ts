import { PaginationMeta } from "@/common/utils/query-builder.util";
import { JobData } from "../../jobs/interface/job.interface";

export interface SavedJobProps {
  id?: string;
  talent_profile_id: string;
  job_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface SavedJobData {
  id: string;
  talentProfileId: string;
  jobId: string;
  createdAt: Date;
}

export interface SavedJobListItem extends JobData {
  savedAt: Date;
}

export interface ListSavedJobsData {
  jobs: SavedJobListItem[];
  pagination: PaginationMeta;
}

export interface SavedJobIdsData {
  ids: string[];
}
