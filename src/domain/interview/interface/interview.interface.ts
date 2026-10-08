import {
  InterviewStatus,
  InterviewType,
  InterviewParty,
  InterviewRsvpStatus,
  InterviewEventType,
  VideoProvider,
  InterviewRecommendation,
} from "@/common";
import type { CalendarLinkResult } from "@/common";

export interface InterviewProps {
  id?: string;
  application_id: string;
  job_id: string;
  company_id: string;
  candidate_id: string;
  type: InterviewType;
  status: InterviewStatus;
  scheduled_at: Date;
  timezone: string;
  duration_minutes: number;
  meeting_link?: string;
  video_provider?: string;
  google_event_id?: string;
  location?: string;
  rating?: number;
  technical_skills_rating?: number;
  communication_rating?: number;
  experience_rating?: number;
  culture_fit_rating?: number;
  recommendation?: InterviewRecommendation;
  feedback?: string;
  reschedule_count: number;
  proposed_reschedule_at?: Date;
  reschedule_requested_at?: Date;
  reminder_job_ids: string[];
  created_at: Date;
  updated_at: Date;
}

export interface InterviewEventProps {
  id?: string;
  interview_id: string;
  event_type: InterviewEventType;
  from_status?: InterviewStatus;
  to_status?: InterviewStatus;
  actor_id?: string;
  actor_role?: string;
  note?: string;
  created_at: Date;
}

export interface InterviewParticipantProps {
  id?: string;
  interview_id: string;
  party: InterviewParty;
  profile_id: string;
  rsvp_status: InterviewRsvpStatus;
  note?: string;
  responded_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface InterviewData {
  id: string;
  applicationId: string;
  jobId: string;
  companyId: string;
  candidateId: string;
  type: InterviewType;
  status: InterviewStatus;
  scheduledAt: Date;
  timezone: string;
  durationMinutes: number;
  meetingLink?: string;
  videoProvider?: string;
  googleEventId?: string;
  location?: string;
  rating?: number;
  technicalSkillsRating?: number;
  communicationRating?: number;
  experienceRating?: number;
  cultureFitRating?: number;
  recommendation?: InterviewRecommendation;
  feedback?: string;
  rescheduleCount: number;
  proposedRescheduleAt?: Date;
  rescheduleRequestedAt?: Date;
  job?: InterviewJobSummary;
  candidate?: InterviewCandidateSummary;
  participants?: InterviewParticipantData[];
  events?: InterviewEventData[];
  calendar?: CalendarLinkResult;
  createdAt: Date;
  updatedAt: Date;
}

export interface InterviewParticipantData {
  id: string;
  interviewId: string;
  party: InterviewParty;
  profileId: string;
  rsvpStatus: InterviewRsvpStatus;
  note?: string;
  respondedAt?: Date;
  profile?: InterviewParticipantSummary;
  createdAt: Date;
  updatedAt: Date;
}

export interface InterviewParticipantSummary {
  id: string;
  firstName: string;
  lastName: string;
  professionalTitle?: string;
  companyName?: string;
  avatarUrl?: string;
  email?: string;
}

export interface InterviewJobSummary {
  id: string;
  title: string;
  companyName: string;
}

export interface InterviewCandidateSummary {
  id: string;
  firstName: string;
  lastName: string;
  professionalTitle?: string;
  avatarUrl?: string;
  email?: string;
}

export interface InterviewEventData {
  id: string;
  eventType: InterviewEventType;
  fromStatus?: InterviewStatus;
  toStatus?: InterviewStatus;
  actorRole?: string;
  note?: string;
  createdAt: Date;
}

export interface ListInterviewsData {
  interviews: InterviewData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export interface InterviewCalendarData {
  interviews: InterviewData[];
  ics: string;
}

export interface ScheduleInterviewInput {
  userId: string;
  applicationId: string;
  type: InterviewType;
  scheduledAt: Date;
  timezone: string;
  durationMinutes: number;
  meetingLink?: string;
  location?: string;
  note?: string;
  candidateIds?: string[];
  interviewerIds?: string[];
  createMeetLink?: boolean;
  videoProvider?: VideoProvider;
}

export interface AddInterviewParticipantsInput {
  id: string;
  userId: string;
  candidateIds?: string[];
  interviewerIds?: string[];
  note?: string;
}

export interface JoinInterviewInput {
  id: string;
  userId: string;
  note?: string;
}

export interface InterviewRsvpInput {
  id: string;
  participantId: string;
  userId: string;
  note?: string;
}

export interface InterviewActionInput {
  id: string;
  userId: string;
  note?: string;
}

export interface RequestRescheduleInput {
  id: string;
  userId: string;
  proposedAt: Date;
  note?: string;
}

export interface RescheduleInterviewInput {
  id: string;
  userId: string;
  scheduledAt: Date;
  timezone?: string;
  note?: string;
}

export interface SubmitFeedbackInput {
  id: string;
  userId: string;
  rating?: number;
  technicalSkills?: number;
  communication?: number;
  experience?: number;
  cultureFit?: number;
  recommendation?: InterviewRecommendation;
  feedback?: string;
}

export interface ListInterviewsInput {
  userId: string;
  status?: InterviewStatus;
  type?: InterviewType;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
  companyName?: string;
}

export interface UpdateInterviewStatusAdminInput {
  id: string;
  userId: string;
  toStatus: InterviewStatus;
  note?: string;
}
