import { AnalyticsEventType, AnalyticsTargetType } from "@/common";

export interface ViewerContext {
  accountType?: string;
  ip_address?: string | null;
  user_agent?: string | null;
}

export interface DailyEntry {
  date: string;
  count: number;
}

export interface StatusCountEntry {
  status: string;
  count: number;
}

export interface PlatformAverages {
  avg_profile_views: number;
  avg_resume_downloads: number;
  avg_applications: number;
  avg_interview_rate: number | null;
  avg_response_rate: number | null;
}

export interface TalentAnalyticsData {
  profile_views: number;
  profile_views_chart: DailyEntry[];
  resume_downloads: number;
  resume_downloads_chart: DailyEntry[];
  job_matches: number;
  total_applications: number;
  applications_by_status: StatusCountEntry[];
  applications_chart: DailyEntry[];
  interview_rate: number | null;
  response_rate: number | null;
  platform_averages: PlatformAverages;
}

export interface ClientAnalyticsData {
  total_jobs: number;
  job_views: number;
  job_views_chart: DailyEntry[];
  total_applications: number;
  applications_chart: DailyEntry[];
  application_rate: number | null;
  hiring_funnel: StatusCountEntry[];
  hires: number;
  time_to_hire_days: number | null;
  cost_per_hire: number | null;
  cost_data_available: boolean;
  quality_of_hire: number | null;
  ratings_count: number;
}

export interface AnalyticsEventProps {
  id?: string;
  event_type: AnalyticsEventType;
  target_type: AnalyticsTargetType;
  target_id: string;
  actor_type?: "talent" | "client" | "anonymous" | null;
  actor_id?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface AnalyticsEventData {
  id?: string;
  event_type: AnalyticsEventType;
  target_type: AnalyticsTargetType;
  target_id: string;
  actor_type?: string | null;
  actor_id?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at?: Date;
}

export interface RecordAnalyticsEventData {
  event_id: string;
  event_type: AnalyticsEventType;
  target_type: AnalyticsTargetType;
  target_id: string;
}

export interface HireRatingProps {
  id?: string;
  application_id: string;
  job_id: string;
  talent_profile_id: string;
  client_profile_id: string;
  rating: number;
  review?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface HireRatingData {
  id?: string;
  application_id: string;
  job_id: string;
  talent_profile_id: string;
  client_profile_id: string;
  rating: number;
  review?: string | null;
  created_at?: Date;
}

export interface AnalyticsPreferencesData {
  weekly_email_opt_in: boolean;
}

export interface WeeklySummaryResult {
  sent: number;
  opted_in: number;
  failed: number;
}
