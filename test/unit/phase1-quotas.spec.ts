import {
  ApplicationType,
  EmploymentType,
  JobStatus,
  PlanType,
  WorkPreference,
} from "@/common";
import { Job } from "@/domain/jobs/entities/job.entity";
import { JobPolicy } from "@/domain/jobs/policies/job.policy";
import { BoostJobUseCase } from "@/domain/jobs/use-cases/boost-job.usecase";
import { UpdateJobUseCase } from "@/domain/jobs/use-cases/update-job.usecase";

function makeJob(
  overrides: Partial<Parameters<typeof Job.fromPersistence>[0]> = {},
) {
  const now = new Date();
  return Job.fromPersistence({
    id: "job-1",
    client_id: "client-1",
    title: "Backend Engineer",
    description: "Build things",
    employment_type: EmploymentType.FULL_TIME,
    work_preference: WorkPreference.REMOTE,
    location: "Lagos",
    skills_required: ["Node.js"],
    status: JobStatus.PUBLISHED,
    application_type: ApplicationType.EASY_APPLY,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    created_at: now,
    updated_at: now,
    ...overrides,
  });
}

describe("Phase 1 — boost gating (allowsBoost)", () => {
  const profileRepo: any = { findByUserId: jest.fn() };
  const jobRepo: any = { findByIdDomain: jest.fn(), save: jest.fn() };
  const planGuard: any = { hasFeature: jest.fn() };

  beforeEach(() => jest.clearAllMocks());

  it("denies boost on the Free plan with an upgrade message", async () => {
    profileRepo.findByUserId.mockResolvedValue({ id: "client-1" });
    jobRepo.findByIdDomain.mockResolvedValue(makeJob());
    planGuard.hasFeature.mockResolvedValue(false);

    const useCase = new BoostJobUseCase(profileRepo, jobRepo, planGuard);
    const result = await useCase.execute({ id: "job-1", userId: "user-1" });

    expect(result.success).toBe(false);
    expect(jobRepo.save).not.toHaveBeenCalled();
  });

  it("boosts a published job on Pro and sets a 30-day window", async () => {
    profileRepo.findByUserId.mockResolvedValue({ id: "client-1" });
    jobRepo.findByIdDomain.mockResolvedValue(makeJob());
    planGuard.hasFeature.mockResolvedValue(true);
    jobRepo.save.mockImplementation((job: Job) => job);

    const before = Date.now();
    const useCase = new BoostJobUseCase(profileRepo, jobRepo, planGuard);
    const result = await useCase.execute({ id: "job-1", userId: "user-1" });

    expect(result.success).toBe(true);
    const saved: Job = jobRepo.save.mock.calls[0][0];
    expect(saved.snapshot().is_boosted).toBe(true);
    const until = saved.snapshot().boosted_until;
    if (!(until instanceof Date)) throw new Error("boosted_until not set");
    expect(until.getTime()).toBeGreaterThan(before + 29 * 24 * 60 * 60 * 1000);
  });

  it("rejects boosting a draft job", async () => {
    profileRepo.findByUserId.mockResolvedValue({ id: "client-1" });
    jobRepo.findByIdDomain.mockResolvedValue(
      makeJob({ status: JobStatus.DRAFT }),
    );
    planGuard.hasFeature.mockResolvedValue(true);

    const useCase = new BoostJobUseCase(profileRepo, jobRepo, planGuard);
    const result = await useCase.execute({ id: "job-1", userId: "user-1" });

    expect(result.success).toBe(false);
    expect(jobRepo.save).not.toHaveBeenCalled();
  });
});

describe("Phase 1 — publish quota (maxActiveJobs)", () => {
  it("blocks DRAFT -> PUBLISHED when the Free plan is full", async () => {
    const profileRepo: any = { findByUserId: jest.fn() };
    const jobRepo: any = {
      findByIdDomain: jest.fn(),
      countByClientIdAndStatus: jest.fn(),
      save: jest.fn(),
    };
    const planGuard: any = {
      getEntitlement: jest.fn().mockResolvedValue({
        effectivePlan: PlanType.FREE,
        limits: { maxActiveJobs: 2 },
      }),
    };

    profileRepo.findByUserId.mockResolvedValue({ id: "client-1" });
    jobRepo.findByIdDomain.mockResolvedValue(
      makeJob({ status: JobStatus.DRAFT }),
    );
    jobRepo.countByClientIdAndStatus.mockResolvedValue(2);

    const useCase = new UpdateJobUseCase(
      profileRepo,
      jobRepo,
      {} as any,
      {} as any,
      {} as any,
      new JobPolicy(),
      {} as any,
      {} as any,
      planGuard,
    );
    const result = await useCase.execute({
      id: "job-1",
      userId: "user-1",
      status: JobStatus.PUBLISHED,
    });

    expect(result.success).toBe(false);
    expect(jobRepo.save).not.toHaveBeenCalled();
  });
});
