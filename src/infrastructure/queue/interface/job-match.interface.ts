export interface JobMatchData {
  jobId: string;
  talentProfileId: string;
  clientUserId: string;
}

export interface MatchJobContext {
  job: {
    title: string;
    description: string;
    skillsRequired: string[];
    experienceRequired?: string;
    employmentType?: string;
    workPreference?: string;
    location?: string;
    country?: string;
    salaryMin?: number | null;
    salaryMax?: number | null;
    currency?: string;
  };
  candidate: {
    name: string;
    professionalTitle?: string;
    yearsOfExperience?: number;
    skills?: string[];
    bio?: string;
    country?: string;
    workPreference?: string;
    employmentType?: string;
    salaryMin?: number | null;
    salaryMax?: number | null;
    currency?: string;
    availabilityDate?: string;
    portfolioUrl?: string;
  };
  workExperience: MatchExperienceItem[];
  education: MatchEducationItem[];
  certifications: MatchCertificationItem[];
}

export interface MatchExperienceItem {
  role: string;
  company: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
}

export interface MatchEducationItem {
  school: string;
  degree?: string;
  field?: string;
}

export interface MatchCertificationItem {
  name: string;
  issuer?: string;
}
