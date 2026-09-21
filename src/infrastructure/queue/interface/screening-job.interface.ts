export interface ScreeningJobData {
  jobId: string;
  applicationId: string;
  clientUserId: string;
}

export interface ScreeningJobContext {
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
    coverLetter?: string;
    proposedRate?: number | null;
    currency?: string;
    skills?: string[];
    bio?: string;
    country?: string;
    workPreference?: string;
  };
  workExperience: ScreeningExperienceItem[];
  education: ScreeningEducationItem[];
  certifications: ScreeningCertificationItem[];
}

export interface ScreeningExperienceItem {
  role: string;
  company: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
}

export interface ScreeningEducationItem {
  school: string;
  degree?: string;
  field?: string;
}

export interface ScreeningCertificationItem {
  name: string;
  issuer?: string;
}
