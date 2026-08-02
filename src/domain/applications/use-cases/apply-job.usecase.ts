import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  AccountType,
  JobStatus,
  OtpType,
  UserRole,
  UserStatus,
  ApplicationStatus,
} from "@/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { Application } from "../entities/application.entity";
import { ApplicationViewService } from "../policies/application.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createAlreadyExistsError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplyJobData } from "../interface/application.interface";
import { AuthMetadata } from "@/domain/auth/interface/auth.interface";

export interface ApplyJobInput {
  jobId: string;
  userId?: string;
  coverLetter?: string;
  proposedRate?: number;
  currency?: string;
  resumeUrl?: string;
  signup?: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    termsAccepted: boolean;
  };
  payload?: AuthMetadata;
}

@Injectable()
export class ApplyJobUseCase {
  private readonly logger = new StructuredLogger(ApplyJobUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly otpRepo: OtpRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly authPublisher: AuthEventPublisher,
    private readonly passwordUtils: PasswordUtils,
    private readonly otpUtil: OtpUtil,
    private readonly viewService: ApplicationViewService,
  ) {}

  async execute(data: ApplyJobInput): Promise<IApiResponse<ApplyJobData>> {
    try {
      const job = await this.jobRepo.findByIdDomain(data.jobId);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }
      if (
        job.status !== JobStatus.PUBLISHED ||
        job.snapshot().expires_at < new Date()
      ) {
        return ResponseBuilder.error(
          createBadRequestError("This job is no longer accepting applications"),
        );
      }

      let talentProfileId: string;
      let accountCreated = false;
      let requiresVerification = false;
      let otpReference: string | undefined;
      let newUserId: string | undefined;

      if (data.signup) {
        if (!this.passwordUtils.isStrong(data.signup.password)) {
          return ResponseBuilder.error(
            createBadRequestError(
              "Password must be at least 8 characters and must not be a common weak pattern",
            ),
          );
        }

        const existingUser = await this.userRepo.findByEmail(data.signup.email);
        if (existingUser) {
          return ResponseBuilder.error(
            createAlreadyExistsError(
              "User",
              "email",
              "Email already registered. Please sign in to apply.",
            ),
          );
        }

        const passwordHash = await this.passwordUtils.hash(
          data.signup.password,
        );

        const userEntity = await this.userRepo.create({
          email: data.signup.email,
          password_hash: passwordHash,
          account_type: AccountType.TALENT,
          roles: [UserRole.USER],
          email_verified: false,
          phone_verified: false,
          status: UserStatus.PENDING_VERIFICATION,
          temp_password: false,
          terms_accepted: data.signup.termsAccepted,
          referral_code: await this.userRepo.generateUniqueReferralCode(),
        });
        const user = this.userRepo.toDomain(userEntity);
        newUserId = user.id;

        const profileEntity = await this.talentProfileRepo.create({
          user_id: user.id,
          first_name: data.signup.firstName,
          last_name: data.signup.lastName,
          resume_url: data.resumeUrl,
        });
        const profile = this.talentProfileRepo.toDomain(profileEntity);
        talentProfileId = profile.id!;

        const code = this.otpUtil.generate6DigitOtp();
        const reference = this.otpUtil.generateOtpReference(
          data.signup.email,
          OtpType.EMAIL_VERIFICATION,
        );
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        const otpEntity = Otp.create({
          reference,
          otp: code,
          user_id: user.id,
          email: data.signup.email,
          type: OtpType.EMAIL_VERIFICATION,
          expires_at: expiresAt,
        });
        const otpProps = otpEntity.snapshot();

        await this.otpRepo.create({
          reference: otpProps.reference,
          otp: otpProps.otp,
          userId: otpProps.user_id,
          email: otpProps.email,
          type: otpProps.type,
          status: otpProps.status,
          attempts: otpProps.attempts,
          maxAttempts: otpProps.max_attempts,
          expiresAt: otpProps.expires_at,
        });

        await this.authPublisher.userRegistered(
          user.id,
          data.signup.email,
          AccountType.TALENT,
          `${data.signup.firstName} ${data.signup.lastName}`,
          data.payload?.ip_address,
        );
        await this.authPublisher.otpGenerated(
          user.id,
          data.signup.email,
          OtpType.EMAIL_VERIFICATION,
          reference,
        );

        accountCreated = true;
        requiresVerification = true;
        otpReference = reference;
      } else {
        const profile = await this.talentProfileRepo.findByUserId(
          data.userId || "",
        );
        if (!profile) {
          return ResponseBuilder.error(
            createNotFoundError("TalentProfile", "userId"),
          );
        }
        talentProfileId = profile.id!;

        if (data.resumeUrl) {
          await this.talentProfileRepo.update(profile.id!, {
            resume_url: data.resumeUrl,
          });
        }
      }

      const existing = await this.applicationRepo.findByJobAndTalent(
        data.jobId,
        talentProfileId,
      );
      if (existing) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Application",
            "job",
            "You have already applied to this job",
          ),
        );
      }

      const application = Application.create({
        job_id: data.jobId,
        talent_profile_id: talentProfileId,
        status: ApplicationStatus.APPLIED,
        cover_letter: data.coverLetter,
        proposed_rate: data.proposedRate,
        currency: data.currency,
      });

      const saved = await this.applicationRepo.createFromDomain(application);

      await this.applicationRepo.addEvent({
        applicationId: saved.id,
        fromStatus: undefined,
        toStatus: ApplicationStatus.APPLIED,
        actorId: newUserId ?? data.userId,
        actorRole: "talent",
      });

      await this.notifyClient(job.title, job.clientId, data.jobId);

      const events = await this.applicationRepo.findEventsByApplicationId(
        saved.id,
      );
      const view = await this.viewService.forTalent(saved, events);

      this.logger.info("Job application submitted", {
        jobId: data.jobId,
        talentProfileId,
        accountCreated,
      });

      return ResponseBuilder.success(
        {
          application: view,
          account_created: accountCreated,
          requires_verification: requiresVerification,
          otp_reference: otpReference,
        },
        accountCreated
          ? "Application submitted. Verify your email to continue."
          : "Application submitted successfully",
      );
    } catch (error) {
      this.logger.error("Apply job failed", error);
      return ResponseBuilder.internalError("Failed to submit application");
    }
  }

  private async notifyClient(
    jobTitle: string,
    clientProfileId: string,
    jobId: string,
  ): Promise<void> {
    try {
      const clientProfile =
        await this.clientProfileRepo.findById(clientProfileId);
      if (!clientProfile) return;

      const user = await this.userRepo.findByIdDomain(clientProfile.user_id);
      if (!user) return;

      await this.notificationHandler.createInAppNotification({
        userId: user.id,
        category: NotificationCategory.APPLICATION,
        title: "New job application",
        message: `Someone applied to your job "${jobTitle}"`,
        metadata: { jobId },
      });
    } catch (error) {
      this.logger.error("Failed to notify client of application", error);
    }
  }
}
