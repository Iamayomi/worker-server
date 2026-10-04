import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  AccountType,
  OtpType,
  UserRole,
  UserStatus,
  ApplicationType,
} from "@/common";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { Job } from "../entities/job.entity";
import {
  ResponseBuilder,
  createNotFoundError,
  createAlreadyExistsError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CreateJobData } from "../interface/job.interface";
import { CreateJobDto } from "@/presentation/jobs/dto/job.dto";
import { AuthMetadata } from "@/domain/auth/interface/auth.interface";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { JobStatus } from "@/common";
import { JobAlertPolicy } from "@/domain/job-alerts/policies/job-alert-policy";
import { JobRiskPolicy } from "@/domain/job-risk/policies/job-risk-policy";

export interface CreateJobInput extends CreateJobDto {
  userId?: string;
  payload?: AuthMetadata;
}

/**
 * CreateJobUseCase
 * Creates a new job listing for a client.
 * Authenticated clients use their profile directly; guests pass a `signup`
 * payload to create the account and job in one step (deferred registration).
 */
@Injectable()
export class CreateJobUseCase {
  private readonly logger = new StructuredLogger(CreateJobUseCase.name);

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly userRepo: UserRepository,
    private readonly otpRepo: OtpRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly otpUtil: OtpUtil,
    private readonly authPublisher: AuthEventPublisher,
    private readonly planGuard: PlanGuardUseCase,
    private readonly jobAlertPolicy: JobAlertPolicy,
    private readonly jobRiskPolicy: JobRiskPolicy,
  ) {}

  async execute(data: CreateJobInput): Promise<IApiResponse<CreateJobData>> {
    try {
      let clientProfileId: string;
      let accountCreated = false;
      let requiresVerification = false;
      let otpReference: string | undefined;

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
              "Email already registered. Please sign in to post a job.",
            ),
          );
        }

        const passwordHash = await this.passwordUtils.hash(
          data.signup.password,
        );

        const userEntity = await this.userRepo.create({
          email: data.signup.email,
          password_hash: passwordHash,
          account_type: AccountType.CLIENT,
          roles: [UserRole.USER],
          email_verified: false,
          phone_verified: false,
          status: UserStatus.PENDING_VERIFICATION,
          temp_password: false,
          terms_accepted: data.signup.termsAccepted,
          referral_code: await this.userRepo.generateUniqueReferralCode(),
        });
        const user = this.userRepo.toDomain(userEntity);

        const profileEntity = await this.clientProfileRepo.create({
          user_id: user.id,
          company_name: data.signup.companyName,
          contact_first_name: data.signup.firstName,
          contact_last_name: data.signup.lastName,
        });
        const profile = this.clientProfileRepo.toDomain(profileEntity);
        clientProfileId = profile.id!;

        const code = this.otpUtil.generate6DigitOtp();
        const reference = this.otpUtil.generateOtpReference(
          data.signup.email,
          OtpType.EMAIL_VERIFICATION,
        );
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        const hashedCode = await this.otpUtil.hashOtp(code);

        const otpEntity = Otp.create({
          reference,
          code: hashedCode,
          user_id: user.id,
          email: data.signup.email,
          type: OtpType.EMAIL_VERIFICATION,
          expires_at: expiresAt,
        });
        const otpProps = otpEntity.snapshot();

        await this.otpRepo.create({
          reference: otpProps.reference,
          code: otpProps.code,
          user_id: otpProps.user_id,
          email: otpProps.email,
          type: otpProps.type,
          status: otpProps.status,
          attempts: otpProps.attempts,
          max_attempts: otpProps.max_attempts,
          expires_at: otpProps.expires_at,
        });

        await this.authPublisher.userRegistered(
          user.id,
          data.signup.email,
          AccountType.CLIENT,
          `${data.signup.firstName} ${data.signup.lastName}`,
          data.payload?.ip_address,
        );
        await this.authPublisher.otpGenerated(
          user.id,
          data.signup.email,
          OtpType.EMAIL_VERIFICATION,
          reference,
          data.payload?.ip_address,
          code,
        );

        accountCreated = true;
        requiresVerification = true;
        otpReference = reference;
      } else {
        const profile = await this.clientProfileRepo.findByUserId(
          data.userId || "",
        );
        if (!profile) {
          return ResponseBuilder.error(createNotFoundError("Client", "userId"));
        }
        clientProfileId = profile.id!;

        // Phase 1 (1.1): only jobs that go live immediately count against the
        // plan's maxActiveJobs. Drafts are always allowed; publishing a draft
        // later is gated in UpdateJobUseCase.
        if ((data.status ?? JobStatus.DRAFT) === JobStatus.PUBLISHED) {
          const entitlement = await this.planGuard.getEntitlement(data.userId);
          const activeJobs = await this.jobRepo.countByClientIdAndStatus(
            clientProfileId,
            JobStatus.PUBLISHED,
          );
          if (activeJobs >= entitlement.limits.maxActiveJobs) {
            return ResponseBuilder.error(
              createBadRequestError(
                `You have reached the maximum of ${entitlement.limits.maxActiveJobs} active job posting(s) on the ${entitlement.effectivePlan} plan. Please upgrade to post more jobs.`,
              ),
            );
          }
        }
      }

      const applicationType =
        data.applicationType ?? ApplicationType.EASY_APPLY;
      if (applicationType === ApplicationType.EMAIL && !data.applicationEmail) {
        return ResponseBuilder.error(
          createBadRequestError(
            "applicationEmail is required when applicationType is email",
          ),
        );
      }
      if (
        applicationType === ApplicationType.EXTERNAL_LINK &&
        !data.applicationExternalUrl
      ) {
        return ResponseBuilder.error(
          createBadRequestError(
            "applicationExternalUrl is required when applicationType is external_link",
          ),
        );
      }

      const entity = Job.create({
        client_id: clientProfileId,
        title: data.title,
        description: data.description,
        category: data.category,
        employment_type: data.employmentType,
        work_preference: data.workPreference,
        location: data.location,
        country: data.country,
        salary_min: data.salaryMin,
        salary_max: data.salaryMax,
        currency: data.currency,
        cost: data.cost,
        skills_required: data.skillsRequired,
        experience_required: data.experienceRequired,
        status: data.status ?? JobStatus.DRAFT,
        application_type: applicationType,
        application_email: data.applicationEmail,
        application_external_url: data.applicationExternalUrl,
        expires_at: new Date(data.expiresAt),
      });

      const props = entity.snapshot();
      const saved = await this.jobRepo.create({
        client_profile_id: props.client_id,
        title: props.title,
        description: props.description,
        category: props.category,
        employment_type: props.employment_type,
        work_preference: props.work_preference,
        location: props.location,
        country: props.country,
        salary_min: props.salary_min,
        salary_max: props.salary_max,
        currency: props.currency,
        cost: props.cost,
        skills_required: props.skills_required,
        experience_required: props.experience_required,
        status: props.status,
        application_type: props.application_type,
        application_email: props.application_email,
        application_external_url: props.application_external_url,
        expires_at: props.expires_at,
      });

      this.logger.info("Job created", {
        profileId: clientProfileId,
        title: data.title,
        accountCreated,
      });

      if (props.status === JobStatus.PUBLISHED) {
        const domainJob = this.jobRepo.toDomain(saved);
        void this.jobAlertPolicy.matchJob(domainJob);
        const clientProfile =
          await this.clientProfileRepo.findByIdDomain(clientProfileId);
        if (clientProfile) {
          void this.jobRiskPolicy.assessJob(domainJob, clientProfile);
        }
      }

      return ResponseBuilder.success(
        {
          ...this.jobRepo.toDomain(saved).toJSON(),
          account_created: accountCreated,
          requires_verification: requiresVerification,
          otp_reference: otpReference,
        },
        accountCreated
          ? "Job posted. Verify your email to activate your account."
          : "Job created successfully",
      );
    } catch (error) {
      this.logger.error("Create job failed", error);
      return ResponseBuilder.internalError("Failed to create job");
    }
  }
}
