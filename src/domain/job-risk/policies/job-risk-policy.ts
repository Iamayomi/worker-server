import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  JobRiskSignalType,
  JobRiskSeverity,
  VerificationStatus,
  JOB_RISK_WEIGHTS,
  riskLevelFromScore,
  riskStatusFromLevel,
} from "@/common";
import { JobRiskAssessmentRepository } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { Job } from "@/domain/jobs/entities/job.entity";
import { JobProps } from "@/domain/jobs/interface/job.interface";
import { ClientProfile } from "@/domain/client-profile/entities/client-profile.entity";
import { JobRiskAssessment } from "../entities/job-risk-assessment.entity";
import { JobRiskSignal } from "../interface/job-risk.interface";

const SUSPICIOUS_URL_SHORTENERS =
  /bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|buff\.ly|ow\.ly/i;
const SUSPICIOUS_TLDS =
  /\.(xyz|top|buzz|club|work|icu|click|link|download|info|loan|racing|review|stream|trade|win|accountant|science|gdn)/i;
const MONEY_REQUEST_KEYWORDS =
  /(?:pay|payment)\s+(?:to|required|upfront|before)|fee|registration\s+fee|training\s+fee|deposit|buy\s+(?:your|an?)\s+(?:own\s+)?(?:kit|uniform|equipment)|upfront\s+(?:payment|fee)|pay\s+to\s+work|start(?:ing)?\s+capital|work\s+from\s+home\s+guaranteed|earn\s+(?:money|cash|daily|weekly)|quick\s+cash|make\s+\$/i;
const SUSPICIOUS_TITLE_KEYWORDS =
  /(.)\1{3,}|(?:job\s+job|earn|cash|urgent.*now|hiring\s+now\s+now)/i;
const SUSPICIOUS_DESCRIPTION_KEYWORDS =
  /earn\s+money|quick\s+cash|work\s+from\s+home\s+guaranteed|make\s+\$/i;

@Injectable()
export class JobRiskPolicy {
  private readonly logger = new StructuredLogger(JobRiskPolicy.name);

  constructor(
    private readonly jobRiskRepo: JobRiskAssessmentRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async assessJob(
    job: Job | JobProps,
    clientProfile: ClientProfile,
  ): Promise<JobRiskAssessment> {
    const props: JobProps = "snapshot" in job ? job.snapshot() : job;
    const signals: JobRiskSignal[] = [];

    this.checkUnrealisticSalary(props, signals);
    this.checkSuspiciousLink(props, signals);
    this.checkMoneyRequest(props, signals);
    this.checkUnverifiedEmployer(clientProfile, signals);
    await this.checkDuplicatePosting(props, signals);
    this.checkSuspiciousDescription(props, signals);
    this.checkFakeCompany(clientProfile, signals);
    await this.checkVelocityBreach(props, signals);
    this.checkSuspiciousTitle(props, signals);
    this.checkMissingRequirements(props, signals);

    const score = Math.min(
      signals.reduce((sum, s) => sum + s.weight, 0),
      100,
    );
    const level = riskLevelFromScore(score);
    const status = riskStatusFromLevel(level);

    this.logger.info("Job risk assessment completed", {
      jobId: props.id,
      score,
      level,
      status,
      signalCount: signals.length,
    });

    const existing = props.id
      ? await this.jobRiskRepo.findByJobIdDomain(props.id)
      : null;

    if (existing) {
      const updated = existing.updateAssessment(score, level, status, signals);
      return this.jobRiskRepo.saveDomain(updated);
    }

    return this.jobRiskRepo.createFromDomain(
      JobRiskAssessment.create({
        job_id: props.id ?? "",
        client_profile_id: clientProfile.id ?? "",
        risk_score: score,
        risk_level: level,
        status,
        signals,
      }),
    );
  }

  private checkUnrealisticSalary(
    props: JobProps,
    signals: JobRiskSignal[],
  ): void {
    if (props.salary_min == null) return;
    if (props.salary_min > 50_000_000) {
      signals.push({
        type: JobRiskSignalType.UNREALISTIC_SALARY,
        severity: JobRiskSeverity.HIGH,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.HIGH],
        message: `Salary minimum (₦${props.salary_min.toLocaleString()}) is unrealistically high.`,
      });
    } else if (
      props.salary_max != null &&
      props.salary_min > props.salary_max
    ) {
      signals.push({
        type: JobRiskSignalType.UNREALISTIC_SALARY,
        severity: JobRiskSeverity.HIGH,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.HIGH],
        message: "Salary minimum exceeds salary maximum.",
      });
    }
  }

  private checkSuspiciousLink(props: JobProps, signals: JobRiskSignal[]): void {
    const url = props.application_external_url;
    if (!url) return;
    if (SUSPICIOUS_URL_SHORTENERS.test(url)) {
      signals.push({
        type: JobRiskSignalType.SUSPICIOUS_LINK,
        severity: JobRiskSeverity.MEDIUM,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.MEDIUM],
        message: "External link uses a URL shortener.",
        metadata: { url },
      });
    } else if (SUSPICIOUS_TLDS.test(url)) {
      signals.push({
        type: JobRiskSignalType.SUSPICIOUS_LINK,
        severity: JobRiskSeverity.LOW,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.LOW],
        message: "External link uses an uncommon top-level domain.",
        metadata: { url },
      });
    }
  }

  private checkMoneyRequest(props: JobProps, signals: JobRiskSignal[]): void {
    const text = `${props.title} ${props.description}`.toLowerCase();
    if (MONEY_REQUEST_KEYWORDS.test(text)) {
      signals.push({
        type: JobRiskSignalType.MONEY_REQUEST,
        severity: JobRiskSeverity.CRITICAL,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.CRITICAL],
        message: "Job posting mentions fees, deposits, or upfront payments.",
      });
    }
  }

  private checkUnverifiedEmployer(
    clientProfile: ClientProfile,
    signals: JobRiskSignal[],
  ): void {
    if (clientProfile.verification_status !== VerificationStatus.VERIFIED) {
      signals.push({
        type: JobRiskSignalType.UNVERIFIED_EMPLOYER,
        severity: JobRiskSeverity.LOW,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.LOW],
        message: "Employer account has not been verified.",
      });
    }
  }

  private async checkDuplicatePosting(
    props: JobProps,
    signals: JobRiskSignal[],
  ): Promise<void> {
    if (!props.client_id) return;
    const existing = await this.jobRiskRepo.findSimilarTitle(
      props.client_id,
      props.title,
      props.id,
    );
    if (existing) {
      signals.push({
        type: JobRiskSignalType.DUPLICATE_POSTING,
        severity: JobRiskSeverity.MEDIUM,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.MEDIUM],
        message: "A very similar job title already exists from this employer.",
      });
    }
  }

  private checkSuspiciousDescription(
    props: JobProps,
    signals: JobRiskSignal[],
  ): void {
    const desc = props.description ?? "";
    const reasons: string[] = [];

    if (desc.length < 50) {
      reasons.push("extremely short description");
    }
    if (desc.length > 0) {
      const upperRatio =
        (desc.match(/[A-Z]/g)?.length ?? 0) /
        (desc.match(/[a-zA-Z]/g)?.length ?? 1);
      if (upperRatio > 0.8) reasons.push("excessive uppercase text");
    }
    if (/!{3,}|\?{3,}/.test(desc)) reasons.push("excessive punctuation");
    if (SUSPICIOUS_DESCRIPTION_KEYWORDS.test(desc)) {
      reasons.push("contains suspicious keyword patterns");
    }

    if (reasons.length > 0) {
      signals.push({
        type: JobRiskSignalType.SUSPICIOUS_DESCRIPTION,
        severity: JobRiskSeverity.HIGH,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.HIGH],
        message: `Suspicious description: ${reasons.join("; ")}.`,
      });
    }
  }

  private checkFakeCompany(
    clientProfile: ClientProfile,
    signals: JobRiskSignal[],
  ): void {
    if (
      !clientProfile.logo_url &&
      !clientProfile.company_description &&
      !clientProfile.website
    ) {
      signals.push({
        type: JobRiskSignalType.FAKE_COMPANY,
        severity: JobRiskSeverity.MEDIUM,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.MEDIUM],
        message:
          "Company profile has no logo, description, or website — possibly incomplete or fake.",
      });
    }
  }

  private async checkVelocityBreach(
    props: JobProps,
    signals: JobRiskSignal[],
  ): Promise<void> {
    if (!props.client_id) return;
    const count = await this.jobRiskRepo.countJobsPostedLast24h(
      props.client_id,
    );
    if (count >= 5) {
      signals.push({
        type: JobRiskSignalType.VELOCITY_BREACH,
        severity: JobRiskSeverity.HIGH,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.HIGH],
        message: `Employer posted ${count} jobs in the last 24 hours.`,
        metadata: { count },
      });
    }
  }

  private checkSuspiciousTitle(
    props: JobProps,
    signals: JobRiskSignal[],
  ): void {
    const title = props.title ?? "";
    const reasons: string[] = [];
    if (title.length < 5) reasons.push("title is very short");
    if (SUSPICIOUS_TITLE_KEYWORDS.test(title)) {
      reasons.push("title contains suspicious patterns");
    }
    if (reasons.length > 0) {
      signals.push({
        type: JobRiskSignalType.SUSPICIOUS_TITLE,
        severity: JobRiskSeverity.MEDIUM,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.MEDIUM],
        message: `Suspicious title: ${reasons.join("; ")}.`,
      });
    }
  }

  private checkMissingRequirements(
    props: JobProps,
    signals: JobRiskSignal[],
  ): void {
    const hasSkills = (props.skills_required?.length ?? 0) > 0;
    const hasExperience = !!props.experience_required?.trim();
    const hasSalary = props.salary_min != null;
    if (!hasSkills && !hasExperience && !hasSalary) {
      signals.push({
        type: JobRiskSignalType.MISSING_REQUIREMENTS,
        severity: JobRiskSeverity.LOW,
        weight: JOB_RISK_WEIGHTS[JobRiskSeverity.LOW],
        message:
          "Job listing has no skills, experience requirements, or salary range — unusually vague.",
      });
    }
  }
}
