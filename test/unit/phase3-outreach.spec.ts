import { AccountType, PlanType, ProfileVisibility } from "@/common";
import { ReachOutUseCase } from "@/domain/talent-profile/use-cases/reach-out.usecase";

describe("Phase 3 — talent outreach gating (3.3)", () => {
  const userRepo: any = { findByIdDomain: jest.fn() };
  const talentProfileRepo: any = { findById: jest.fn(), toDomain: jest.fn() };
  const outreachRepo: any = { create: jest.fn() };
  const planGuard: any = {
    requirePlan: jest.fn(),
    getEntitlement: jest.fn(),
  };
  const usageLimitService: any = { checkMonthlyLimit: jest.fn() };
  const notificationHandler: any = { createInAppNotification: jest.fn() };

  const useCase = () =>
    new ReachOutUseCase(
      userRepo,
      talentProfileRepo,
      outreachRepo,
      planGuard,
      usageLimitService,
      notificationHandler,
    );

  beforeEach(() => jest.clearAllMocks());

  it("denies outreach on the Free plan", async () => {
    planGuard.requirePlan.mockResolvedValue(
      "Talent outreach requires the pro plan.",
    );

    const result = await useCase().execute({
      talentProfileId: "profile-1",
      clientUserId: "client-1",
      roleTitle: "Backend Engineer",
      message: "Hi, great fit!",
    });

    expect(result.success).toBe(false);
    expect(outreachRepo.create).not.toHaveBeenCalled();
  });

  it("sends outreach on Pro within quota and notifies the talent", async () => {
    planGuard.requirePlan.mockResolvedValue(null);
    planGuard.getEntitlement.mockResolvedValue({
      effectivePlan: PlanType.PRO,
      limits: { maxMonthlyOutreach: 50 },
    });
    userRepo.findByIdDomain.mockResolvedValue({
      account_type: AccountType.CLIENT,
    });
    talentProfileRepo.findById.mockResolvedValue({ id: "profile-1" });
    talentProfileRepo.toDomain.mockReturnValue({
      user_id: "talent-1",
      id: "profile-1",
      visibility: ProfileVisibility.PUBLIC,
    });
    usageLimitService.checkMonthlyLimit.mockResolvedValue({
      allowed: true,
      remaining: 49,
    });
    outreachRepo.create.mockResolvedValue({
      id: "outreach-1",
      role_title: "Backend Engineer",
      status: "sent",
      created_at: new Date(),
    });

    const result = await useCase().execute({
      talentProfileId: "profile-1",
      clientUserId: "client-1",
      roleTitle: "Backend Engineer",
      message: "Hi, great fit!",
    });

    expect(result.success).toBe(true);
    expect(notificationHandler.createInAppNotification).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "talent-1" }),
    );
  });

  it("blocks outreach past the monthly quota", async () => {
    planGuard.requirePlan.mockResolvedValue(null);
    planGuard.getEntitlement.mockResolvedValue({
      effectivePlan: PlanType.PRO,
      limits: { maxMonthlyOutreach: 50 },
    });
    userRepo.findByIdDomain.mockResolvedValue({
      account_type: AccountType.CLIENT,
    });
    talentProfileRepo.findById.mockResolvedValue({ id: "profile-1" });
    talentProfileRepo.toDomain.mockReturnValue({
      user_id: "talent-1",
      id: "profile-1",
      visibility: ProfileVisibility.PUBLIC,
    });
    usageLimitService.checkMonthlyLimit.mockResolvedValue({
      allowed: false,
      remaining: 0,
    });

    const result = await useCase().execute({
      talentProfileId: "profile-1",
      clientUserId: "client-1",
      roleTitle: "Backend Engineer",
      message: "Hi, great fit!",
    });

    expect(result.success).toBe(false);
    expect(outreachRepo.create).not.toHaveBeenCalled();
  });
});
