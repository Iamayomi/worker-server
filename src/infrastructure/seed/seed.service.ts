import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { hash } from "bcryptjs";
import { UserRepository } from "../database/user/user.repository";
import { ClientProfileRepository } from "../database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "../database/talent-profile/talent-profile.repository";
import { JobRepository } from "../database/jobs/job.repository";
import { ApplicationRepository } from "../database/applications/application.repository";
import { ReferralRepository } from "../database/referral/referral.repository";
import { EmailTemplateRepository } from "../database/email-template/email-template.repository";
import { ConversationRepository } from "../database/chat/conversation.repository";
import { ConversationParticipantRepository } from "../database/chat/conversation-participant.repository";
import { MessageRepository } from "../database/chat/message.repository";
import { FollowRepository } from "../database/follows/follow.repository";
import { SavedJobRepository } from "../database/saved-jobs/saved-job.repository";
import { WorkExperienceRepository } from "../database/talent-experience/work-experience.repository";
import { EducationRepository } from "../database/talent-education/education.repository";
import { CertificationRepository } from "../database/talent-cert/certification.repository";
import { InterviewRepository } from "../database/interview/interview.repository";
import { SubscriptionRepository } from "../database/billing/subscription.repository";
import { InvoiceRepository } from "../database/billing/invoice.repository";
import { WebhookReceiptRepository } from "../database/billing/webhook-receipt.repository";
import { GoogleCalendarTokenRepository } from "../database/google-calendar/google-calendar-token.repository";
import { GoogleGmailTokenRepository } from "../database/google-gmail/google-gmail-token.repository";
import { DeviceTokenRepository } from "../database/device-token/device-token.repository";
import { NotificationRepository } from "../database/notification/notification.repository";
import { NotificationPreferenceRepository } from "../database/notification-preference/notification-preference.repository";
import { OtpRepository } from "../database/otp/otp.repository";
import { ArticleRepository } from "../database/content/article.repository";
import { PageRepository } from "../database/content/page.repository";
import { JobAlertRepository } from "../database/job-alerts/job-alert.repository";
import { JobRiskAssessmentRepository } from "../database/job-risk-assessment/job-risk-assessment.repository";
import { AuditLogRepository } from "../database/audit/audit-log.repository";
import { AccountLinkRepository } from "../database/account-link/account-link.repository";
import { FraudSignalRepository } from "../database/fraud-signal/fraud-signal.repository";
import { AnalyticsEventRepository } from "../database/analytics/analytics-event.repository";
import { HireRatingRepository } from "../database/hire-rating/hire-rating.repository";
import { UserReportRepository } from "../database/safety/user-report.repository";
import { UserBlockRepository } from "../database/safety/user-block.repository";
import { ContentReportRepository } from "../database/content-report/content-report.repository";
import { UserBadgeRepository } from "../database/user-badge/user-badge.repository";
import { UserDocumentRepository } from "../database/user-document/user-document.repository";
import { DevicePlatform } from "../database/device-token/device-token.entity";
import {
  UserRole,
  AccountType,
  UserStatus,
  VerificationStatus,
  JobStatus,
  ProfileVisibility,
  ApplicationStatus,
  ReferralStatus,
  ContentStatus,
  ContentType,
  InterviewParty,
  InterviewRecommendation,
  InterviewStatus,
  ModerationStatus,
  NotificationStatus,
  OtpStatus,
  ReportStatus,
} from "../../common";
import { RolesUtil } from "../../common/utils/roles.util";

import {
  superAdminSeed,
  demoClients,
  demoTalents,
  demoApplications,
  bulkClients,
  bulkTalents,
  bulkApplications,
  emailTemplateSeeds,
  ADMIN_EMAIL,
  accountLinkSeeds,
  analyticsEventSeeds,
  articleSeeds,
  auditLogSeeds,
  certificationSeeds,
  contentReportSeeds,
  conversationSeeds,
  deviceTokenSeeds,
  educationSeeds,
  followSeeds,
  fraudSignalSeeds,
  googleCalendarTokenSeeds,
  googleGmailTokenSeeds,
  hireRatingSeeds,
  interviewSeeds,
  invoiceSeeds,
  jobAlertSeeds,
  jobRiskSeeds,
  notificationPreferenceSeeds,
  notificationSeeds,
  otpSeeds,
  pageSeeds,
  savedJobSeeds,
  subscriptionSeeds,
  userBadgeSeeds,
  userBlockSeeds,
  userDocumentSeeds,
  userReportSeeds,
  webhookReceiptSeeds,
  workExperienceSeeds,
} from "./data";
import type { DemoClientSeed, DemoJobSeed, DemoTalentSeed } from "./data";

const DEFAULT_PASSWORD = "Password123!";

const SEED_CONCURRENCY = 8;

async function mapWithConcurrency<T, R>(
  items: T[],
  processItem: (item: T) => Promise<R>,
  limit = SEED_CONCURRENCY,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function next(): Promise<void> {
    const idx = cursor++;
    if (idx >= items.length) return;
    results[idx] = await processItem(items[idx]);
    await next();
  }

  const runners = Array.from(
    { length: Math.min(limit, items.length) },
    () => next(),
  );
  await Promise.all(runners);
  return results;
}

interface EventStep {
  from?: ApplicationStatus;
  to: ApplicationStatus;
  actorRole: "talent" | "client";
}

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly rolesUtil: RolesUtil,
    private readonly userRepo: UserRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly referralRepo: ReferralRepository,
    private readonly emailTemplateRepo: EmailTemplateRepository,
    private readonly conversationRepo: ConversationRepository,
    private readonly conversationParticipantRepo: ConversationParticipantRepository,
    private readonly messageRepo: MessageRepository,
    private readonly followRepo: FollowRepository,
    private readonly savedJobRepo: SavedJobRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
    private readonly educationRepo: EducationRepository,
    private readonly certificationRepo: CertificationRepository,
    private readonly interviewRepo: InterviewRepository,
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly webhookReceiptRepo: WebhookReceiptRepository,
    private readonly googleCalendarTokenRepo: GoogleCalendarTokenRepository,
    private readonly googleGmailTokenRepo: GoogleGmailTokenRepository,
    private readonly deviceTokenRepo: DeviceTokenRepository,
    private readonly notificationRepo: NotificationRepository,
    private readonly notificationPreferenceRepo: NotificationPreferenceRepository,
    private readonly otpRepo: OtpRepository,
    private readonly articleRepo: ArticleRepository,
    private readonly pageRepo: PageRepository,
    private readonly jobAlertRepo: JobAlertRepository,
    private readonly jobRiskRepo: JobRiskAssessmentRepository,
    private readonly auditLogRepo: AuditLogRepository,
    private readonly accountLinkRepo: AccountLinkRepository,
    private readonly fraudSignalRepo: FraudSignalRepository,
    private readonly analyticsEventRepo: AnalyticsEventRepository,
    private readonly hireRatingRepo: HireRatingRepository,
    private readonly userReportRepo: UserReportRepository,
    private readonly userBlockRepo: UserBlockRepository,
    private readonly contentReportRepo: ContentReportRepository,
    private readonly userBadgeRepo: UserBadgeRepository,
    private readonly userDocumentRepo: UserDocumentRepository,
  ) {}

  async seed(): Promise<void> {
    const passwordHash = await hash(DEFAULT_PASSWORD, 12);

    this.logger.log("Starting database seed...");

    await this.seedSuperAdmin();
    await this.seedDemoData(passwordHash);
    await this.seedBulkData(passwordHash);
    await this.seedEmailTemplates();
    await this.seedEnrichment(passwordHash);

    this.logger.log("Seed complete");
  }

  private async seedSuperAdmin(): Promise<void> {
    const email =
      this.configService.get<string>("SUPER_ADMIN_EMAIL") ||
      superAdminSeed.email;

    if (await this.userRepo.existsByEmail(email)) {
      this.logger.verbose(`Super admin already exists: ${email}`);
      return;
    }

    const superAdminPasswordHash = await hash(
      this.configService.get<string>("SUPER_ADMIN_PASSWORD") ||
        DEFAULT_PASSWORD,
      12,
    );

    await this.userRepo.create({
      email,
      password_hash: superAdminPasswordHash,
      account_type: AccountType.ADMIN,
      roles: this.rolesUtil.buildDefaultRoles([UserRole.SUPER_ADMIN]),
      email_verified: true,
      status: UserStatus.ACTIVE,
    });

    this.logger.log(`Super admin created: ${email}`);
  }

  private async seedDemoData(passwordHash: string): Promise<void> {
    const clientUserIds: Record<string, string> = {};
    const clientProfileIds: Record<string, string> = {};
    const talentUserIds: Record<string, string> = {};
    const talentProfileIds: Record<string, string> = {};
    const talentNames: Record<string, string> = {};
    const jobIds: Record<string, string> = {};

    await mapWithConcurrency(demoClients, async client => {
      const clientUserId = await this.seedUser(
        client.email,
        passwordHash,
        AccountType.CLIENT,
        [UserRole.CLIENT_OWNER],
      );
      clientUserIds[client.email] = clientUserId;
      const profileId = await this.seedClientProfile(client, clientUserId);
      clientProfileIds[client.email] = profileId;

      for (const job of client.jobs) {
        const jobId = await this.seedJob(profileId, job);
        jobIds[`${client.email}::${job.title}`] = jobId;
      }
    });

    await mapWithConcurrency(demoTalents, async talent => {
      const talentUserId = await this.seedUser(
        talent.email,
        passwordHash,
        AccountType.TALENT,
        [UserRole.TALENT],
      );
      talentUserIds[talent.email] = talentUserId;
      talentNames[talent.email] = `${talent.firstName} ${talent.lastName}`;
      talentProfileIds[talent.email] = await this.seedTalentProfile(
        talent,
        talentUserId,
      );
    });

    let applicationsSeeded = 0;
    await mapWithConcurrency(
      demoApplications,
      async application => {
        const talentProfileId = talentProfileIds[application.talentEmail];
        const jobId =
          jobIds[`${application.companyEmail}::${application.jobTitle}`];
        if (!talentProfileId || !jobId) {
          this.logger.warn(
            `Skipping application for missing talent/job: ${application.talentEmail} -> ${application.jobTitle}`,
          );
          return;
        }

        const created = await this.seedApplication(
          application,
          jobId,
          talentProfileId,
          talentUserIds[application.talentEmail],
          clientUserIds[application.companyEmail],
          talentNames[application.talentEmail],
        );
        if (created) applicationsSeeded += 1;
      },
    );

    this.logger.log(
      `Demo data seeded: ${demoClients.length} clients, ${demoTalents.length} talents, ${Object.keys(jobIds).length} jobs, ${applicationsSeeded} applications`,
    );
  }

  private async seedUser(
    email: string,
    passwordHash: string,
    accountType: AccountType = AccountType.TALENT,
    roles: UserRole[] = [UserRole.USER],
  ): Promise<string> {
    const expectedRoles = this.rolesUtil.buildDefaultRoles(roles);
    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      const rolesMatch =
        existing.roles.length === expectedRoles.length &&
        expectedRoles.every(role => existing.roles.includes(role));

      if (existing.account_type !== accountType || !rolesMatch) {
        await this.userRepo.updateDomain(existing.id, {
          account_type: accountType,
          roles: expectedRoles,
        });
        this.logger.log(
          `Demo user reconciled: ${email} (${accountType}, ${expectedRoles.join(",")})`,
        );
      }
      return existing.id;
    }

    const entity = await this.userRepo.create({
      email,
      password_hash: passwordHash,
      account_type: accountType,
      roles: this.rolesUtil.buildDefaultRoles(roles),
      email_verified: true,
      phone_verified: false,
      status: UserStatus.ACTIVE,
      temp_password: false,
      terms_accepted: true,
    });

    this.logger.log(`Demo user created: ${email}`);
    return entity.id;
  }

  private async seedBulkData(passwordHash: string): Promise<void> {
    const clientUserIds: Record<string, string> = {};
    const talentUserIds: Record<string, string> = {};
    const talentProfileIds: Record<string, string> = {};
    const talentNames: Record<string, string> = {};
    const jobIds: Record<string, string> = {};

    await mapWithConcurrency(bulkClients, async client => {
      const clientUserId = await this.seedUser(
        client.email,
        passwordHash,
        AccountType.CLIENT,
        [UserRole.CLIENT_OWNER],
      );
      clientUserIds[client.email] = clientUserId;
      const profileId = await this.seedClientProfile(client, clientUserId);
      for (const job of client.jobs) {
        const jobId = await this.seedJob(profileId, job);
        jobIds[`${client.email}::${job.title}`] = jobId;
      }
    });

    await mapWithConcurrency(bulkTalents, async talent => {
      const talentUserId = await this.seedUser(
        talent.email,
        passwordHash,
        AccountType.TALENT,
        [UserRole.TALENT],
      );
      talentUserIds[talent.email] = talentUserId;
      talentNames[talent.email] = `${talent.firstName} ${talent.lastName}`;
      talentProfileIds[talent.email] = await this.seedTalentProfile(
        talent,
        talentUserId,
      );
    });

    let applicationsSeeded = 0;
    await mapWithConcurrency(
      bulkApplications,
      async application => {
        const talentProfileId = talentProfileIds[application.talentEmail];
        const jobId =
          jobIds[`${application.companyEmail}::${application.jobTitle}`];
        if (!talentProfileId || !jobId) {
          this.logger.warn(
            `Skipping bulk application for missing talent/job: ${application.talentEmail} -> ${application.jobTitle}`,
          );
          return;
        }

        const created = await this.seedApplication(
          application,
          jobId,
          talentProfileId,
          talentUserIds[application.talentEmail],
          clientUserIds[application.companyEmail],
          talentNames[application.talentEmail],
        );
        if (created) applicationsSeeded += 1;
      },
    );

    this.logger.log(
      `Bulk data seeded: ${bulkClients.length} clients, ${bulkTalents.length} talents, ${Object.keys(jobIds).length} jobs, ${applicationsSeeded} applications`,
    );

    await this.seedReferrals(talentUserIds);
  }

  private async seedReferrals(
    talentUserIds: Record<string, string>,
  ): Promise<void> {
    const partnerEmails = bulkTalents.slice(0, 20).map(t => t.email);
    const referredEmails = bulkTalents.slice(20, 50).map(t => t.email);
    const statuses = [
      ReferralStatus.COMPLETED,
      ReferralStatus.ACTIVE,
      ReferralStatus.PENDING,
      ReferralStatus.CANCELLED,
    ];

    let seeded = 0;
    for (let i = 0; i < referredEmails.length; i++) {
      const partnerEmail = partnerEmails[i % partnerEmails.length];
      const referredEmail = referredEmails[i];
      const partnerId = talentUserIds[partnerEmail];
      const referredUserId = talentUserIds[referredEmail];
      if (!partnerId || !referredUserId) continue;

      const existing =
        await this.referralRepo.findByReferredEmail(referredEmail);
      if (existing) continue;

      const status = statuses[i % statuses.length];
      const commission =
        status === ReferralStatus.COMPLETED ? 50 + (i % 6) * 10 : 0;

      await this.referralRepo.create({
        partner_id: partnerId,
        referred_user_id: referredUserId,
        referred_email: referredEmail,
        status,
        commission: status === ReferralStatus.COMPLETED ? commission : 0,
        notes:
          status === ReferralStatus.COMPLETED ? "Referral completed" : null,
      });
      seeded += 1;
    }

    this.logger.log(`${seeded} referrals seeded`);
  }

  private async seedClientProfile(
    client: DemoClientSeed,
    userId: string,
  ): Promise<string> {
    const existing = await this.clientProfileRepo.findOne({ user_id: userId });
    if (existing) return existing.id;

    const entity = await this.clientProfileRepo.create({
      user_id: userId,
      company_name: client.companyName,
      industry: client.industry,
      company_size: client.companySize,
      country: client.country,
      company_description: client.companyDescription,
      website: client.website,
      contact_first_name: client.contactFirstName,
      contact_last_name: client.contactLastName,
      verification_status: VerificationStatus.VERIFIED,
    });

    this.logger.log(`Client profile created: ${client.companyName}`);
    return entity.id;
  }

  private async seedTalentProfile(
    talent: DemoTalentSeed,
    userId: string,
  ): Promise<string> {
    const existing = await this.talentProfileRepo.findOne({ user_id: userId });
    if (existing) return existing.id;

    const entity = await this.talentProfileRepo.create({
      user_id: userId,
      first_name: talent.firstName,
      last_name: talent.lastName,
      country: talent.country,
      state_of_residence: talent.stateOfResidence,
      professional_title: talent.professionalTitle,
      bio: talent.bio,
      years_of_experience: talent.yearsOfExperience,
      employment_type: talent.employmentType,
      work_preference: talent.workPreference,
      skills: talent.skills,
      visibility: ProfileVisibility.PUBLIC,
    });

    this.logger.log(
      `Talent profile created: ${talent.firstName} ${talent.lastName}`,
    );
    return entity.id;
  }

  private async seedJob(
    clientProfileId: string,
    job: DemoJobSeed,
  ): Promise<string> {
    const existing = await this.jobRepo.findOne({
      client_profile_id: clientProfileId,
      title: job.title,
    });
    if (existing) return existing.id;

    const expiresAt = new Date(
      Date.now() + job.expiresInDays * 24 * 60 * 60 * 1000,
    );

    const entity = await this.jobRepo.create({
      client_profile_id: clientProfileId,
      title: job.title,
      description: job.description,
      category: job.category,
      employment_type: job.employmentType,
      work_preference: job.workPreference,
      location: job.location,
      country: job.country,
      salary_min: job.salaryMin,
      salary_max: job.salaryMax,
      currency: job.currency,
      skills_required: job.skillsRequired,
      experience_required: job.experienceRequired,
      status: JobStatus.PUBLISHED,
      expires_at: expiresAt,
    });

    this.logger.log(`Job created: ${job.title}`);
    return entity.id;
  }

  private async seedApplication(
    application: (typeof demoApplications)[number],
    jobId: string,
    talentProfileId: string,
    talentUserId: string | undefined,
    clientUserId: string | undefined,
    applicantName: string,
  ): Promise<boolean> {
    const existing = await this.applicationRepo.findByJobAndTalent(
      jobId,
      talentProfileId,
    );
    if (existing) return false;

    const applicationEntity = await this.applicationRepo.create({
      job_id: jobId,
      talent_profile_id: talentProfileId,
      applicant_name: applicantName,
      applicant_email: application.talentEmail,
      status: application.status,
      cover_letter: application.coverLetter,
      proposed_rate:
        application.proposedRate != null
          ? String(application.proposedRate)
          : undefined,
      currency: application.currency,
      client_note: application.clientNote,
      rejection_reason: application.rejectionReason,
    });

    for (const step of this.eventChain(application.status)) {
      await this.applicationRepo.addEvent({
        applicationId: applicationEntity.id,
        fromStatus: step.from,
        toStatus: step.to,
        actorId: step.actorRole === "talent" ? talentUserId : clientUserId,
        actorRole: step.actorRole,
      });
    }

    this.logger.log(
      `Application seeded: ${application.talentEmail} -> ${application.jobTitle} (${application.status})`,
    );
    return true;
  }

  private eventChain(status: ApplicationStatus): EventStep[] {
    const talent: EventStep["actorRole"] = "talent";
    const client: EventStep["actorRole"] = "client";
    const base: EventStep[] = [
      { to: ApplicationStatus.APPLIED, actorRole: talent },
    ];

    switch (status) {
      case ApplicationStatus.APPLIED:
        return base;
      case ApplicationStatus.UNDER_REVIEW:
        return [
          ...base,
          {
            from: ApplicationStatus.APPLIED,
            to: ApplicationStatus.UNDER_REVIEW,
            actorRole: client,
          },
        ];
      case ApplicationStatus.SHORTLISTED:
        return [
          ...this.eventChain(ApplicationStatus.UNDER_REVIEW),
          {
            from: ApplicationStatus.UNDER_REVIEW,
            to: ApplicationStatus.SHORTLISTED,
            actorRole: client,
          },
        ];
      case ApplicationStatus.INTERVIEW:
        return [
          ...this.eventChain(ApplicationStatus.SHORTLISTED),
          {
            from: ApplicationStatus.SHORTLISTED,
            to: ApplicationStatus.INTERVIEW,
            actorRole: client,
          },
        ];
      case ApplicationStatus.OFFERED:
        return [
          ...this.eventChain(ApplicationStatus.INTERVIEW),
          {
            from: ApplicationStatus.INTERVIEW,
            to: ApplicationStatus.OFFERED,
            actorRole: client,
          },
        ];
      case ApplicationStatus.ACCEPTED:
        return [
          ...this.eventChain(ApplicationStatus.OFFERED),
          {
            from: ApplicationStatus.OFFERED,
            to: ApplicationStatus.ACCEPTED,
            actorRole: talent,
          },
        ];
      case ApplicationStatus.WITHDRAWN:
        return [
          ...base,
          {
            from: ApplicationStatus.APPLIED,
            to: ApplicationStatus.WITHDRAWN,
            actorRole: talent,
          },
        ];
      case ApplicationStatus.REJECTED:
        return [
          ...base,
          {
            from: ApplicationStatus.APPLIED,
            to: ApplicationStatus.REJECTED,
            actorRole: client,
          },
        ];
    }
  }

  private async seedEmailTemplates(): Promise<void> {
    let created = 0;
    let updated = 0;

    for (const tpl of emailTemplateSeeds) {
      const existing = await this.emailTemplateRepo.findByKey(tpl.key);
      if (existing) {
        await this.emailTemplateRepo.update(existing.id, {
          name: tpl.name,
          category: tpl.category,
          subject: tpl.subject,
          html_content: tpl.html_content,
          text_content: null,
          variables: tpl.variables,
          status: tpl.status,
        });
        updated++;
        continue;
      }

      await this.emailTemplateRepo.create({
        name: tpl.name,
        key: tpl.key,
        category: tpl.category,
        subject: tpl.subject,
        html_content: tpl.html_content,
        text_content: null,
        variables: tpl.variables,
        status: tpl.status,
      });

      created++;
    }

    this.logger.log(
      `Email templates synchronized (${created} created, ${updated} updated)`,
    );
  }

  private async seedEnrichment(passwordHash: string): Promise<void> {
    const adminUser = await this.userRepo.findByEmail(ADMIN_EMAIL);

    const clientUserIds: Record<string, string> = {};
    const clientProfileIds: Record<string, string> = {};
    const talentUserIds: Record<string, string> = {};
    const talentProfileIds: Record<string, string> = {};
    const jobIds: Record<string, string> = {};

    await mapWithConcurrency(demoClients, async client => {
      const clientUserId = await this.seedUser(
        client.email,
        passwordHash,
        AccountType.CLIENT,
        [UserRole.CLIENT_OWNER],
      );
      clientUserIds[client.email] = clientUserId;
      clientProfileIds[client.email] = await this.seedClientProfile(
        client,
        clientUserId,
      );
      for (const job of client.jobs) {
        jobIds[`${client.email}::${job.title}`] = await this.seedJob(
          clientProfileIds[client.email],
          job,
        );
      }
    });

    await mapWithConcurrency(demoTalents, async talent => {
      const talentUserId = await this.seedUser(
        talent.email,
        passwordHash,
        AccountType.TALENT,
        [UserRole.TALENT],
      );
      talentUserIds[talent.email] = talentUserId;
      talentProfileIds[talent.email] = await this.seedTalentProfile(
        talent,
        talentUserId,
      );
    });

    const resolveJobId = (jobKey: string): string => {
      const id = jobIds[jobKey];
      if (!id) throw new Error(`Seed enrichment: unknown job key ${jobKey}`);
      return id;
    };

    const resolveUserId = (email: string): string => {
      const id =
        clientUserIds[email] ?? talentUserIds[email] ?? adminUser?.id;
      if (!id) throw new Error(`Seed enrichment: unknown user email ${email}`);
      return id;
    };

    const resolveTalentProfileId = (email: string): string => {
      const id = talentProfileIds[email];
      if (!id) throw new Error(`Seed enrichment: unknown talent ${email}`);
      return id;
    };

    const resolveApplicationId = async (
      applicationKey: string,
    ): Promise<string> => {
      const [talentEmail, companyEmail, jobTitle] = applicationKey.split("::");
      const jobId = resolveJobId(`${companyEmail}::${jobTitle}`);
      const talentProfileId = resolveTalentProfileId(talentEmail);
      const application = await this.applicationRepo.findByJobAndTalent(
        jobId,
        talentProfileId,
      );
      if (!application) {
        throw new Error(
          `Seed enrichment: missing application for ${applicationKey}`,
        );
      }
      return application.id;
    };

    const conversationMessageIds: Record<string, string> = {};

    await this.seedChat(
      conversationSeeds,
      clientUserIds,
      talentUserIds,
      resolveJobId,
      conversationMessageIds,
    );
    await this.seedFollows(followSeeds, resolveUserId);
    await this.seedSavedJobs(savedJobSeeds, resolveTalentProfileId, resolveJobId);
    await this.seedProfessionalProfiles(
      talentProfileIds,
      resolveTalentProfileId,
    );
    await this.seedInterviews(interviewSeeds, resolveApplicationId);
    await this.seedBilling();
    await this.seedGoogleTokens();
    await this.seedDeviceTokens(resolveUserId);
    await this.seedNotifications(resolveUserId);
    await this.seedOtp(resolveUserId);
    await this.seedContent();
    await this.seedJobAlerts(resolveUserId);
    await this.seedJobRisks(resolveJobId);
    await this.seedAuditLogs(resolveUserId, adminUser);
    await this.seedAccountLinks(resolveUserId);
    await this.seedFraudSignals(resolveUserId, adminUser);
    await this.seedAnalyticsEvents(resolveUserId, resolveTalentProfileId, resolveJobId);
    await this.seedHireRatings(resolveApplicationId, resolveTalentProfileId);
    await this.seedSafety(resolveUserId);
    await this.seedContentReports(resolveUserId, adminUser, conversationMessageIds);
    await this.seedBadgesAndDocuments(resolveUserId);

    this.logger.log("Enrichment data seeded");
  }

  private async seedChat(
    conversations: typeof conversationSeeds,
    clientUserIds: Record<string, string>,
    talentUserIds: Record<string, string>,
    resolveJobId: (jobKey: string) => string,
    conversationMessageIds: Record<string, string>,
  ): Promise<void> {
    let conversationsSeeded = 0;
    let messagesSeeded = 0;

    for (const conv of conversations) {
      const jobId = resolveJobId(conv.jobKey);
      const clientUserId = clientUserIds[conv.clientEmail];
      const talentUserId = talentUserIds[conv.talentEmail];
      if (!clientUserId || !talentUserId) {
        this.logger.warn(
          `Skipping seed conversation ${conv.key}: missing participant user`,
        );
        continue;
      }

      let conversation = await this.conversationRepo.findOne({
        job_id: jobId,
        created_by: clientUserId,
      });

      if (!conversation) {
        conversation = await this.conversationRepo.create({
          job_id: jobId,
          created_by: clientUserId,
          status: conv.status,
        });
        conversationsSeeded += 1;
      }

      const participantData = [
        { conversation_id: conversation.id, user_id: clientUserId, last_read_at: new Date() },
        { conversation_id: conversation.id, user_id: talentUserId, last_read_at: null },
      ];
      for (const participant of participantData) {
        const existing =
          await this.conversationParticipantRepo.findOne({
            conversation_id: conversation.id,
            user_id: participant.user_id,
          });
        if (existing) continue;
        await this.conversationParticipantRepo.create(participant);
      }

      const ids: string[] = [];
      for (const msg of conv.messages) {
        const senderId =
          msg.from === "client" ? clientUserId : talentUserId;
        const existing = await this.messageRepo.findOne({
          conversation_id: conversation.id,
          sender_id: senderId,
          body: msg.body,
        });
        if (existing) {
          ids.push(existing.id);
          continue;
        }
        const created = await this.messageRepo.create({
          conversation_id: conversation.id,
          sender_id: senderId,
          body: msg.body,
        });
        ids.push(created.id);
        messagesSeeded += 1;
      }

      const lastMessage = ids.length
        ? await this.messageRepo.findById(ids[ids.length - 1])
        : null;
      if (lastMessage && !conversation.last_message_at) {
        await this.conversationRepo.update(conversation.id, {
          last_message_at: lastMessage.created_at,
          last_message_preview: lastMessage.body,
        });
        conversation = await this.conversationRepo.findById(conversation.id);
      }

      if (ids.length) conversationMessageIds[conv.key] = ids[0];
    }

    this.logger.log(
      `Chat seeded: ${conversationsSeeded} conversations, ${messagesSeeded} messages`,
    );
  }

  private async seedFollows(
    follows: typeof followSeeds,
    resolveUserId: (email: string) => string,
  ): Promise<void> {
    let seeded = 0;
    for (const follow of follows) {
      const followerId = resolveUserId(follow.followerEmail);
      const followedId = resolveUserId(follow.followedEmail);
      const existing = await this.followRepo.findOne({
        follower_id: followerId,
        followed_id: followedId,
      });
      if (existing) continue;
      await this.followRepo.create({
        follower_id: followerId,
        followed_id: followedId,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} follows seeded`);
  }

  private async seedSavedJobs(
    savedJobs: typeof savedJobSeeds,
    resolveTalentProfileId: (email: string) => string,
    resolveJobId: (jobKey: string) => string,
  ): Promise<void> {
    let seeded = 0;
    for (const saved of savedJobs) {
      const talentProfileId = resolveTalentProfileId(saved.talentEmail);
      const jobId = resolveJobId(saved.jobKey);
      const existing = await this.savedJobRepo.findOne({
        talent_profile_id: talentProfileId,
        job_id: jobId,
      });
      if (existing) continue;
      await this.savedJobRepo.create({
        talent_profile_id: talentProfileId,
        job_id: jobId,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} saved jobs seeded`);
  }

  private async seedProfessionalProfiles(
    talentProfileIds: Record<string, string>,
    resolveTalentProfileId: (email: string) => string,
  ): Promise<void> {
    let experiences = 0;
    for (const exp of workExperienceSeeds) {
      const talentProfileId = resolveTalentProfileId(exp.talentEmail);
      const existing = await this.workExperienceRepo.findOne({
        talent_profile_id: talentProfileId,
        company_name: exp.companyName,
        role: exp.role,
      });
      if (existing) continue;
      await this.workExperienceRepo.create({
        talent_profile_id: talentProfileId,
        company_name: exp.companyName,
        role: exp.role,
        description: exp.description,
        start_date: exp.startDate,
        end_date: exp.endDate,
        is_current: exp.isCurrent,
      });
      experiences += 1;
    }

    let educations = 0;
    for (const edu of educationSeeds) {
      const talentProfileId = resolveTalentProfileId(edu.talentEmail);
      const existing = await this.educationRepo.findOne({
        talent_profile_id: talentProfileId,
        institution: edu.institution,
        degree: edu.degree,
      });
      if (existing) continue;
      await this.educationRepo.create({
        talent_profile_id: talentProfileId,
        institution: edu.institution,
        degree: edu.degree,
        field_of_study: edu.fieldOfStudy,
        start_date: edu.startDate,
        end_date: edu.endDate,
        is_current: edu.isCurrent,
      });
      educations += 1;
    }

    let certifications = 0;
    for (const cert of certificationSeeds) {
      const talentProfileId = resolveTalentProfileId(cert.talentEmail);
      const existing = await this.certificationRepo.findOne({
        talent_profile_id: talentProfileId,
        name: cert.name,
        issuer: cert.issuer,
      });
      if (existing) continue;
      await this.certificationRepo.create({
        talent_profile_id: talentProfileId,
        name: cert.name,
        issuer: cert.issuer,
        issue_date: cert.issueDate,
        expiry_date: cert.expiryDate,
        credential_url: cert.credentialUrl,
      });
      certifications += 1;
    }

    this.logger.log(
      `Profile enrichment seeded: ${experiences} experiences, ${educations} educations, ${certifications} certifications`,
    );
  }

  private async seedInterviews(
    interviews: typeof interviewSeeds,
    resolveApplicationId: (applicationKey: string) => Promise<string>,
  ): Promise<void> {
    let interviewsSeeded = 0;
    for (const interview of interviews) {
      const applicationId = await resolveApplicationId(
        interview.applicationKey,
      );
      const existing = await this.interviewRepo.findOne({
        application_id: applicationId,
      });
      if (existing) continue;

      const application = await this.applicationRepo.findById(applicationId);
      if (!application) continue;
      const job = await this.jobRepo.findById(application.job_id);
      if (!job) continue;

      const created = await this.interviewRepo.create({
        application_id: applicationId,
        job_id: application.job_id,
        company_id: job.client_profile_id,
        candidate_id: application.talent_profile_id,
        type: interview.type,
        status: interview.status,
        scheduled_at: interview.scheduledAt,
        timezone: interview.timezone,
        duration_minutes: interview.durationMinutes,
        video_provider: interview.videoProvider,
        location: interview.location,
        rating: interview.rating,
        recommendation: interview.recommendation,
        feedback: interview.feedback,
      });
      interviewsSeeded += 1;

      for (const event of interview.events) {
        await this.interviewRepo.addEvent({
          interviewId: created.id,
          eventType: event.eventType,
          fromStatus: event.fromStatus,
          toStatus: event.toStatus,
          actorRole: event.actorRole,
          note: event.note,
        });
      }

      for (const participant of interview.participants) {
        await this.interviewRepo.addParticipant({
          interviewId: created.id,
          party: participant.party,
          profileId:
            participant.party === "talent"
              ? application.talent_profile_id
              : job.client_profile_id,
          rsvpStatus: participant.rsvpStatus,
          note: participant.note,
        });
      }
    }
    this.logger.log(`${interviewsSeeded} interviews seeded`);
  }

  private async seedBilling(): Promise<void> {
    const subscriptionIds: Record<string, string> = {};
    let subscriptionsSeeded = 0;

    for (const sub of subscriptionSeeds) {
      const user = await this.userRepo.findByEmail(sub.userEmail);
      if (!user) continue;
      const existing = await this.subscriptionRepo.findOne({
        user_id: user.id,
        flw_subscription_id: sub.flwSubscriptionId,
      });
      if (!existing) {
        const now = new Date();
        const created = await this.subscriptionRepo.create({
          user_id: user.id,
          plan: sub.plan,
          status: sub.status,
          interval: sub.interval,
          amount: sub.amount,
          currency: sub.currency,
          flw_subscription_id: sub.flwSubscriptionId,
          flw_plan_id: sub.flwPlanId,
          tx_ref: sub.txRef,
          current_period_start: sub.interval === "monthly" ? addDays(now, -20) : addDays(now, -300),
          current_period_end: sub.interval === "monthly" ? addDays(now, 10) : addDays(now, 65),
          cancel_at_period_end: sub.cancelAtPeriodEnd,
          trial_ends_at:
            sub.status === "trialing" ? addDays(now, 7) : null,
          cancelled_at: null,
        });
        subscriptionIds[sub.txRef] = created.id;
        subscriptionsSeeded += 1;
      } else {
        subscriptionIds[sub.txRef] = existing.id;
      }
    }

    let invoicesSeeded = 0;
    for (const invoice of invoiceSeeds) {
      const user = await this.userRepo.findByEmail(invoice.userEmail);
      if (!user) continue;
      const subscriptionId = subscriptionIds[invoice.subscriptionTxRef] ?? null;
      const existing = await this.invoiceRepo.findOne({ tx_ref: invoice.txRef });
      if (existing) continue;
      await this.invoiceRepo.create({
        user_id: user.id,
        subscription_id: subscriptionId,
        tx_ref: invoice.txRef,
        flw_transaction_id: invoice.flwTransactionId,
        plan: invoice.plan,
        amount: invoice.amount,
        currency: invoice.currency,
        status: invoice.status,
        paid_at:
          invoice.status === "paid" ? new Date() : null,
      });
      invoicesSeeded += 1;
    }

    let receiptsSeeded = 0;
    for (const receipt of webhookReceiptSeeds) {
      const existing = await this.webhookReceiptRepo.findOne({
        tx_ref: receipt.txRef,
        event_type: receipt.eventType,
      });
      if (existing) continue;
      await this.webhookReceiptRepo.create({
        transaction_id: receipt.transactionId,
        tx_ref: receipt.txRef,
        event_type: receipt.eventType,
        payload: receipt.payload,
        status: receipt.status,
      });
      receiptsSeeded += 1;
    }

    this.logger.log(
      `Billing seeded: ${subscriptionsSeeded} subscriptions, ${invoicesSeeded} invoices, ${receiptsSeeded} webhook receipts`,
    );
  }

  private async seedGoogleTokens(): Promise<void> {
    let calendars = 0;
    for (const token of googleCalendarTokenSeeds) {
      const user = await this.userRepo.findByEmail(token.userEmail);
      if (!user) continue;
      const existing = await this.googleCalendarTokenRepo.findOne({
        user_id: user.id,
      });
      if (existing) continue;
      await this.googleCalendarTokenRepo.upsertForUser(user.id, {
        googleEmail: token.googleEmail,
        accessTokenEnc: "seed_access_token_enc",
        refreshTokenEnc: "seed_refresh_token_enc",
        expiresAt: addHours(new Date(), 1),
        scopes: token.scopes,
      });
      calendars += 1;
    }

    let gmails = 0;
    for (const token of googleGmailTokenSeeds) {
      const user = await this.userRepo.findByEmail(token.userEmail);
      if (!user) continue;
      const existing = await this.googleGmailTokenRepo.findOne({
        user_id: user.id,
      });
      if (existing) continue;
      await this.googleGmailTokenRepo.upsertForUser(user.id, {
        googleEmail: token.googleEmail,
        accessTokenEnc: "seed_access_token_enc",
        refreshTokenEnc: "seed_refresh_token_enc",
        expiresAt: addHours(new Date(), 1),
        scopes: token.scopes,
      });
      gmails += 1;
    }

    this.logger.log(`${calendars} calendar tokens, ${gmails} gmail tokens seeded`);
  }

  private async seedDeviceTokens(
    resolveUserId: (email: string) => string,
  ): Promise<void> {
    let seeded = 0;
    for (const token of deviceTokenSeeds) {
      const existing = await this.deviceTokenRepo.findOne({
        token: token.token,
      });
      if (existing) continue;
      await this.deviceTokenRepo.create({
        user_id: resolveUserId(token.userEmail),
        token: token.token,
        platform: token.platform as DevicePlatform,
        is_active: true,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} device tokens seeded`);
  }

  private async seedNotifications(
    resolveUserId: (email: string) => string,
  ): Promise<void> {
    let notificationsSeeded = 0;
    for (const notification of notificationSeeds) {
      const userId = resolveUserId(notification.recipientEmail);
      const existing = await this.notificationRepo.findOne({
        user_id: userId,
        title: notification.title,
        message: notification.message,
      });
      if (existing) continue;

      const now = new Date();
      await this.notificationRepo.create({
        user_id: userId,
        sender_id: notification.senderEmail
          ? resolveUserId(notification.senderEmail)
          : null,
        type: notification.type,
        category: notification.category,
        title: notification.title,
        message: notification.message,
        status: notification.status,
        sent_at: notification.status === NotificationStatus.PENDING ? null : now,
        read_at:
          notification.status === NotificationStatus.READ ? now : null,
      });
      notificationsSeeded += 1;
    }

    let preferencesSeeded = 0;
    for (const preference of notificationPreferenceSeeds) {
      const userId = resolveUserId(preference.userEmail);
      const existing = await this.notificationPreferenceRepo.findOne({
        user_id: userId,
      });
      if (existing) {
        continue;
      }
      await this.notificationPreferenceRepo.create({
        user_id: userId,
        preferences: preference.preferences,
      });
      preferencesSeeded += 1;
    }

    this.logger.log(
      `${notificationsSeeded} notifications, ${preferencesSeeded} preference rows seeded`,
    );
  }

  private async seedOtp(
    resolveUserId: (email: string) => string,
  ): Promise<void> {
    let seeded = 0;
    for (const otp of otpSeeds) {
      const existing = await this.otpRepo.findOne({
        reference: otp.reference,
      });
      if (existing) continue;
      await this.otpRepo.create({
        reference: otp.reference,
        code: otp.code,
        user_id: resolveUserId(otp.userEmail),
        email: otp.userEmail,
        type: otp.type,
        status: otp.status,
        attempts: otp.status === OtpStatus.FAILED ? 3 : 0,
        max_attempts: 3,
        expires_at: addHours(new Date(), 4),
        verified_at:
          otp.status === OtpStatus.VERIFIED ? new Date() : undefined,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} OTP codes seeded`);
  }

  private async seedContent(): Promise<void> {
    let articles = 0;
    for (const article of articleSeeds) {
      const author = await this.userRepo.findByEmail(article.authorEmail);
      if (!author) continue;
      const existing = await this.articleRepo.findOne({
        slug: article.slug,
      });
      if (existing) continue;
      await this.articleRepo.create({
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt,
        content: article.content,
        category: article.category,
        tags: article.tags,
        status: article.status,
        author_id: author.id,
        published_at:
          article.status === ContentStatus.PUBLISHED ? new Date() : undefined,
      });
      articles += 1;
    }

    let pages = 0;
    for (const page of pageSeeds) {
      const existing = await this.pageRepo.findOne({ slug: page.slug });
      if (existing) continue;
      await this.pageRepo.create({
        slug: page.slug,
        title: page.title,
        hero_title: page.heroTitle,
        hero_subtitle: page.heroSubtitle,
        sections: page.sections,
        status: page.status,
      });
      pages += 1;
    }

    this.logger.log(`${articles} articles, ${pages} pages seeded`);
  }

  private async seedJobAlerts(
    resolveUserId: (email: string) => string,
  ): Promise<void> {
    let seeded = 0;
    for (const alert of jobAlertSeeds) {
      const existing = await this.jobAlertRepo.findOne({
        user_id: resolveUserId(alert.userEmail),
        role: alert.role,
        location: alert.location,
      });
      if (existing) continue;
      await this.jobAlertRepo.create({
        user_id: resolveUserId(alert.userEmail),
        role: alert.role,
        location: alert.location,
        country: alert.country,
        salary_min: alert.salaryMin,
        currency: alert.currency,
        skills: alert.skills,
        active: true,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} job alerts seeded`);
  }

  private async seedJobRisks(
    resolveJobId: (jobKey: string) => string,
  ): Promise<void> {
    let seeded = 0;
    for (const risk of jobRiskSeeds) {
      const jobId = resolveJobId(risk.jobKey);
      const job = await this.jobRepo.findById(jobId);
      if (!job) continue;
      const existing = await this.jobRiskRepo.findOne({ job_id: jobId });
      if (existing) continue;
      await this.jobRiskRepo.create({
        job_id: jobId,
        client_profile_id: job.client_profile_id,
        risk_score: risk.riskScore,
        risk_level: risk.riskLevel,
        status: risk.status,
        signals: risk.signals,
        reviewed_at: risk.adminNote ? new Date() : null,
        admin_note: risk.adminNote,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} job risk assessments seeded`);
  }

  private async seedAuditLogs(
    resolveUserId: (email: string) => string,
    adminUser: { id: string } | null,
  ): Promise<void> {
    let seeded = 0;
    for (const audit of auditLogSeeds) {
      const actor = await this.userRepo.findByEmail(audit.actorEmail);
      if (!actor) continue;

      let targetId: string | null = null;
      if (audit.targetIdReference === "self") {
        targetId = actor.id;
      }

      const existing = await this.auditLogRepo.findOne({
        actor_id: actor.id,
        action: audit.action,
        target_type: audit.targetType,
        ...(targetId ? { target_id: targetId } : {}),
      });
      if (existing) continue;

      await this.auditLogRepo.create({
        actor_id: actor.id,
        actor_email: actor.email,
        action: audit.action,
        target_type: audit.targetType,
        target_id: targetId,
        severity: audit.severity,
        ip_address: audit.ipAddress,
        user_agent: "Wokka Seed Script",
        metadata: { source: "seed" },
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} audit logs seeded`);
  }

  private async seedAccountLinks(
    resolveUserId: (email: string) => string,
  ): Promise<void> {
    let seeded = 0;
    const now = new Date();
    for (const link of accountLinkSeeds) {
      const existing = await this.accountLinkRepo.findOne({
        user_id: resolveUserId(link.userEmail),
        link_type: link.linkType,
        link_value: link.linkValue,
      });
      if (existing) continue;
      await this.accountLinkRepo.create({
        user_id: resolveUserId(link.userEmail),
        link_type: link.linkType,
        link_value: link.linkValue,
        first_seen_at: now,
        last_seen_at: now,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} account links seeded`);
  }

  private async seedFraudSignals(
    resolveUserId: (email: string) => string,
    adminUser: { id: string } | null,
  ): Promise<void> {
    let seeded = 0;
    for (const signal of fraudSignalSeeds) {
      const existing = await this.fraudSignalRepo.findOne({
        user_id: resolveUserId(signal.userEmail),
        signal_type: signal.signalType,
        description: signal.description,
      });
      if (existing) continue;

      const reviewedBy = signal.reviewedByEmail
        ? await this.userRepo.findByEmail(signal.reviewedByEmail)
        : null;

      await this.fraudSignalRepo.create({
        user_id: resolveUserId(signal.userEmail),
        signal_type: signal.signalType,
        severity: signal.severity,
        status: signal.status,
        description: signal.description,
        ip_address: signal.ipAddress,
        device_info: signal.deviceInfo,
        reviewed_by: reviewedBy ? reviewedBy.id : null,
        reviewed_at: reviewedBy ? new Date() : null,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} fraud signals seeded`);
  }

  private async seedAnalyticsEvents(
    resolveUserId: (email: string) => string,
    resolveTalentProfileId: (email: string) => string,
    resolveJobId: (jobKey: string) => string,
  ): Promise<void> {
    let seeded = 0;
    for (const event of analyticsEventSeeds) {
      const actorId = event.actorEmail
        ? resolveUserId(event.actorEmail)
        : undefined;
      const actorType = event.actorEmail?.startsWith("client@")
        ? "client"
        : "talent";

      const targetId =
        event.targetType === "talent_profile"
          ? resolveTalentProfileId(event.targetEmail as string)
          : resolveJobId(event.targetJobKey as string);

      const existing = await this.analyticsEventRepo.findOne({
        event_type: event.eventType,
        target_type: event.targetType,
        target_id: targetId,
        ...(actorId ? { actor_id: actorId } : {}),
      });
      if (existing) continue;

      await this.analyticsEventRepo.create({
        event_type: event.eventType,
        target_type: event.targetType,
        target_id: targetId,
        actor_type: actorType,
        actor_id: actorId ?? null,
        ip_address: "127.0.0.1",
        user_agent: "Wokka Seed Script",
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} analytics events seeded`);
  }

  private async seedHireRatings(
    resolveApplicationId: (applicationKey: string) => Promise<string>,
    resolveTalentProfileId: (email: string) => string,
  ): Promise<void> {
    let seeded = 0;
    for (const rating of hireRatingSeeds) {
      const applicationId = await resolveApplicationId(rating.applicationKey);
      const existing = await this.hireRatingRepo.findOne({
        application_id: applicationId,
      });
      if (existing) continue;

      const application = await this.applicationRepo.findById(applicationId);
      if (!application) continue;
      const job = await this.jobRepo.findById(application.job_id);
      if (!job) continue;

      await this.hireRatingRepo.create({
        application_id: applicationId,
        job_id: application.job_id,
        talent_profile_id: application.talent_profile_id,
        client_profile_id: job.client_profile_id,
        rating: rating.rating,
        review: rating.review,
      });
      seeded += 1;
    }
    this.logger.log(`${seeded} hire ratings seeded`);
  }

  private async seedSafety(
    resolveUserId: (email: string) => string,
  ): Promise<void> {
    let reports = 0;
    for (const report of userReportSeeds) {
      const reporterId = resolveUserId(report.reporterEmail);
      const reportedId = resolveUserId(report.reportedEmail);
      const existing = await this.userReportRepo.findOne({
        reporter_id: reporterId,
        reported_id: reportedId,
      });
      if (existing) continue;

      const admin = report.adminEmail
        ? await this.userRepo.findByEmail(report.adminEmail)
        : null;

      await this.userReportRepo.create({
        reporter_id: reporterId,
        reported_id: reportedId,
        reason: report.reason,
        description: report.description,
        status: report.status,
        action_taken: report.actionTaken,
        admin_id: admin ? admin.id : null,
        admin_note: report.adminNote,
        resolved_at:
          report.status === ReportStatus.RESOLVED ? new Date() : null,
      });
      reports += 1;
    }

    let blocks = 0;
    for (const block of userBlockSeeds) {
      const existing = await this.userBlockRepo.findOne({
        blocker_id: resolveUserId(block.blockerEmail),
        blocked_id: resolveUserId(block.blockedEmail),
      });
      if (existing) continue;
      await this.userBlockRepo.create({
        blocker_id: resolveUserId(block.blockerEmail),
        blocked_id: resolveUserId(block.blockedEmail),
        reason: block.reason,
      });
      blocks += 1;
    }

    this.logger.log(`${reports} user reports, ${blocks} user blocks seeded`);
  }

  private async seedContentReports(
    resolveUserId: (email: string) => string,
    adminUser: { id: string } | null,
    conversationMessageIds: Record<string, string>,
  ): Promise<void> {
    let seeded = 0;
    for (const report of contentReportSeeds) {
      const reporterId = resolveUserId(report.reporterEmail);
      const admin = report.adminEmail
        ? await this.userRepo.findByEmail(report.adminEmail)
        : null;
      const resolvedAt =
        report.status === ModerationStatus.RESOLVED ? new Date() : null;

      let targetId: string | null = null;
      if (report.targetType === ContentType.ARTICLE) {
        const slug = report.targetDescription.replace("slug: ", "").trim();
        const article = await this.articleRepo.findOne({ slug });
        targetId = article?.id ?? null;
      } else if (report.targetType === ContentType.MESSAGE) {
        const conversationKey = report.targetDescription
          .replace("conversation: ", "")
          .trim();
        targetId = conversationMessageIds[conversationKey] ?? null;
      }

      if (!targetId) continue;
      const existing = await this.contentReportRepo.findOne({
        reporter_id: reporterId,
        target_type: report.targetType,
        target_id: targetId,
      });
      if (existing) continue;

      await this.contentReportRepo.create({
        reporter_id: reporterId,
        target_type: report.targetType,
        target_id: targetId,
        reason: report.reason,
        description: report.description,
        status: report.status,
        action_taken: report.actionTaken,
        admin_id: admin ? admin.id : null,
        admin_note: report.adminNote,
        resolved_at: resolvedAt,
      });
      seeded += 1;
    }

    this.logger.log(`${seeded} content reports seeded`);
  }

  private async seedBadgesAndDocuments(
    resolveUserId: (email: string) => string,
  ): Promise<void> {
    let badges = 0;
    for (const badge of userBadgeSeeds) {
      const userId = resolveUserId(badge.userEmail);
      const existing = await this.userBadgeRepo.findOne({ user_id: userId });
      if (existing) continue;
      await this.userBadgeRepo.create({
        user_id: userId,
        tier: badge.tier,
        status: badge.status,
        tx_ref: badge.txRef,
        purchased_at: new Date(),
        expires_at: addDays(new Date(), 365),
      });
      badges += 1;
    }

    let documents = 0;
    for (const doc of userDocumentSeeds) {
      const userId = resolveUserId(doc.userEmail);
      const existing = await this.userDocumentRepo.findOne({ user_id: userId });
      if (existing) continue;
      await this.userDocumentRepo.create({
        user_id: userId,
        verification_status: doc.verificationStatus,
        verification_type: doc.verificationType,
        document_urls: doc.documentUrls,
        document_types: doc.documentTypes,
        submitted_at: doc.submittedAt,
      });
      documents += 1;
    }

    this.logger.log(`${badges} badges, ${documents} documents seeded`);
  }
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function addHours(date: Date, hours: number): Date {
  const result = new Date(date);
  result.setHours(result.getHours() + hours);
  return result;
}
