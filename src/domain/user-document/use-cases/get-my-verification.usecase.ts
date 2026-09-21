import { Injectable } from "@nestjs/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { UserDocumentRepository } from "@/infrastructure/database/user-document/user-document.repository";
import { UserBadgeRepository } from "@/infrastructure/database/user-badge/user-badge.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import type { VerificationData } from "../interface/verification.interface";
import { buildVerificationView } from "../policies/verification.policy";

/**
 * GetMyVerificationUseCase
 * Returns the caller's document-verification state plus the badge eligibility
 * (tier, price, whether a purchase is possible). A missing row is treated as
 * a fresh, never-submitted record rather than an error.
 */
@Injectable()
export class GetMyVerificationUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly documentRepo: UserDocumentRepository,
    private readonly badgeRepo: UserBadgeRepository,
  ) {}

  async execute(userId: string): Promise<IApiResponse<VerificationData>> {
    const user = await this.userRepo.findByIdDomain(userId);
    if (!user) {
      return ResponseBuilder.error(createNotFoundError("User", "id"));
    }

    const [document, badge] = await Promise.all([
      this.documentRepo.findByUserId(userId),
      this.badgeRepo.findByUserId(userId),
    ]);
    const data = buildVerificationView(document, badge, user, new Date());
    return ResponseBuilder.success(data, "Verification status retrieved");
  }
}
