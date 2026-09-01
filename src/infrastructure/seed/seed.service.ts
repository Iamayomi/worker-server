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
import {
  UserRole,
  AccountType,
  UserStatus,
  VerificationStatus,
  JobStatus,
  ProfileVisibility,
  ApplicationStatus,
  ReferralStatus,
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
} from "./data";
import type { DemoClientSeed, DemoJobSeed, DemoTalentSeed } from "./data";

const DEFAULT_PASSWORD = "Password123!";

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
  ) {}

  async seed(): Promise<void> {
    const passwordHash = await hash(DEFAULT_PASSWORD, 12);

    this.logger.log("Starting database seed...");

    await this.seedSuperAdmin(passwordHash);
    await this.seedDemoData(passwordHash);
    await this.seedBulkData(passwordHash);
    await this.seedEmailTemplates();

    this.logger.log("Seed complete");
  }

  private async seedSuperAdmin(passwordHash: string): Promise<void> {
    const email =
      this.configService.get<string>("SUPER_ADMIN_EMAIL") ||
      superAdminSeed.email;

    if (await this.userRepo.existsByEmail(email)) {
      this.logger.verbose(`Super admin already exists: ${email}`);
      return;
    }

    await this.userRepo.create({
      email,
      password_hash: passwordHash,
      account_type: AccountType.ADMIN,
      roles: this.rolesUtil.buildDefaultRoles([UserRole.SUPER_ADMIN]),
      status: UserStatus.ACTIVE,
    });

    this.logger.log(`Super admin created: ${email}`);
  }

  private async seedDemoData(passwordHash: string): Promise<void> {
    const clientUserIds: Record<string, string> = {};
    const clientProfileIds: Record<string, string> = {};
    const talentUserIds: Record<string, string> = {};
    const talentProfileIds: Record<string, string> = {};
    const jobIds: Record<string, string> = {};

    for (const client of demoClients) {
      const clientUserId = await this.seedUser(client.email, passwordHash);
      clientUserIds[client.email] = clientUserId;
      const profileId = await this.seedClientProfile(client, clientUserId);
      clientProfileIds[client.email] = profileId;

      for (const job of client.jobs) {
        const jobId = await this.seedJob(profileId, job);
        jobIds[`${client.email}::${job.title}`] = jobId;
      }
    }

    for (const talent of demoTalents) {
      const talentUserId = await this.seedUser(talent.email, passwordHash);
      talentUserIds[talent.email] = talentUserId;
      talentProfileIds[talent.email] = await this.seedTalentProfile(
        talent,
        talentUserId,
      );
    }

    let applicationsSeeded = 0;
    for (const application of demoApplications) {
      const talentProfileId = talentProfileIds[application.talentEmail];
      const jobId =
        jobIds[`${application.companyEmail}::${application.jobTitle}`];
      if (!talentProfileId || !jobId) {
        this.logger.warn(
          `Skipping application for missing talent/job: ${application.talentEmail} -> ${application.jobTitle}`,
        );
        continue;
      }

      const created = await this.seedApplication(
        application,
        jobId,
        talentProfileId,
        talentUserIds[application.talentEmail],
        clientUserIds[application.companyEmail],
      );
      if (created) applicationsSeeded += 1;
    }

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
    const existing = await this.userRepo.findByEmail(email);
    if (existing) return existing.id;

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
    const jobIds: Record<string, string> = {};

    for (const client of bulkClients) {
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
    }

    for (const talent of bulkTalents) {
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
    }

    let applicationsSeeded = 0;
    for (const application of bulkApplications) {
      const talentProfileId = talentProfileIds[application.talentEmail];
      const jobId =
        jobIds[`${application.companyEmail}::${application.jobTitle}`];
      if (!talentProfileId || !jobId) {
        this.logger.warn(
          `Skipping bulk application for missing talent/job: ${application.talentEmail} -> ${application.jobTitle}`,
        );
        continue;
      }

      const created = await this.seedApplication(
        application,
        jobId,
        talentProfileId,
        talentUserIds[application.talentEmail],
        clientUserIds[application.companyEmail],
      );
      if (created) applicationsSeeded += 1;
    }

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
  ): Promise<boolean> {
    const existing = await this.applicationRepo.findByJobAndTalent(
      jobId,
      talentProfileId,
    );
    if (existing) return false;

    const applicationEntity = await this.applicationRepo.create({
      job_id: jobId,
      talent_profile_id: talentProfileId,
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
    let seeded = 0;

    for (const tpl of emailTemplateSeeds) {
      const existing = await this.emailTemplateRepo.findByKey(tpl.key);
      if (existing) {
        this.logger.verbose(`Email template already exists: ${tpl.key}`);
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

      seeded++;
    }

    this.logger.log(`Seeded ${seeded} email templates`);
  }
}
