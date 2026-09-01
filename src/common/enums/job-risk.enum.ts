export enum JobRiskSignalType {
  UNREALISTIC_SALARY = "unrealistic_salary",
  SUSPICIOUS_LINK = "suspicious_link",
  MONEY_REQUEST = "money_request",
  UNVERIFIED_EMPLOYER = "unverified_employer",
  DUPLICATE_POSTING = "duplicate_posting",
  SUSPICIOUS_DESCRIPTION = "suspicious_description",
  FAKE_COMPANY = "fake_company",
  VELOCITY_BREACH = "velocity_breach",
  SUSPICIOUS_TITLE = "suspicious_title",
  MISSING_REQUIREMENTS = "missing_requirements",
}

export enum JobRiskSeverity {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  CRITICAL = "critical",
}

export enum JobRiskLevel {
  NONE = "none",
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  CRITICAL = "critical",
}

export enum JobRiskStatus {
  PASS = "pass",
  REVIEW_REQUIRED = "review_required",
  BLOCKED = "blocked",
}

export const JOB_RISK_WEIGHTS: Record<JobRiskSeverity, number> = {
  [JobRiskSeverity.LOW]: 3,
  [JobRiskSeverity.MEDIUM]: 8,
  [JobRiskSeverity.HIGH]: 15,
  [JobRiskSeverity.CRITICAL]: 25,
};

export function riskLevelFromScore(score: number): JobRiskLevel {
  if (score >= 80) return JobRiskLevel.CRITICAL;
  if (score >= 60) return JobRiskLevel.HIGH;
  if (score >= 40) return JobRiskLevel.MEDIUM;
  if (score >= 20) return JobRiskLevel.LOW;
  return JobRiskLevel.NONE;
}

export function riskStatusFromLevel(level: JobRiskLevel): JobRiskStatus {
  if (level === JobRiskLevel.CRITICAL || level === JobRiskLevel.HIGH) {
    return JobRiskStatus.REVIEW_REQUIRED;
  }
  if (level === JobRiskLevel.MEDIUM) {
    return JobRiskStatus.REVIEW_REQUIRED;
  }
  return JobRiskStatus.PASS;
}
