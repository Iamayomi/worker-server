import { Injectable } from "@nestjs/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { UserDocumentRepository } from "@/infrastructure/database/user-document/user-document.repository";
import { UserBadgeRepository } from "@/infrastructure/database/user-badge/user-badge.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
  createConflictError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AccountType,
  DocumentType,
  VerificationStatus,
  VerificationType,
} from "@/common";
import type { VerificationData } from "../interface/verification.interface";
import {
  buildVerificationView,
  allowedDocumentTypes,
} from "../policies/verification.policy";
import { resolveBadgeTier } from "@/domain/user-badge/policies/badge.policy";
import { emptyUserDocument } from "@/domain/user-document/entities/factory";

export interface SubmitVerificationInput {
  userId: string;
  documentUrls: string[];
  documentTypes?: DocumentType[];
  notes?: string;
}

/**
 * SubmitVerificationUseCase
 * Free gate: the user submits identity/business documents which an admin then
 * reviews. Only talent/client accounts are eligible; admins have no profile.
 * Uploading happens via POST /verification/upload; this endpoint just records
 * the resulting document URLs on the document record.
 */
@Injectable()
export class SubmitVerificationUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly documentRepo: UserDocumentRepository,
    private readonly badgeRepo: UserBadgeRepository,
  ) {}

  async execute(
    input: SubmitVerificationInput,
  ): Promise<IApiResponse<VerificationData>> {
    const docs = (input.documentUrls ?? []).map(u => u.trim()).filter(Boolean);
    if (docs.length === 0) {
      return ResponseBuilder.error(
        createConflictError("At least one document URL is required"),
      );
    }

    const user = await this.userRepo.findByIdDomain(input.userId);
    if (!user) {
      return ResponseBuilder.error(createNotFoundError("User", "id"));
    }

    if (
      user.account_type !== AccountType.TALENT &&
      user.account_type !== AccountType.CLIENT
    ) {
      return ResponseBuilder.error(
        createForbiddenError("Only talent and client accounts can verify"),
      );
    }

    const fallbackType =
      user.account_type === AccountType.CLIENT
        ? DocumentType.BUSINESS_REGISTRATION
        : DocumentType.NATIONAL_ID;
    const rawTypes = (input.documentTypes ?? [])
      .map(t => t.trim())
      .filter(Boolean) as DocumentType[];
    if (rawTypes.length > 0 && rawTypes.length !== docs.length) {
      return ResponseBuilder.error(
        createBadRequestError(
          "documentTypes count must match documentUrls count",
        ),
      );
    }
    const types =
      rawTypes.length === docs.length ? rawTypes : docs.map(() => fallbackType);

    const eligibleTier = resolveBadgeTier(user.account_type);
    const allowed = allowedDocumentTypes(eligibleTier);
    const invalidTypes = [...new Set(types)].filter(t => !allowed.includes(t));
    if (invalidTypes.length > 0) {
      return ResponseBuilder.error(
        createBadRequestError(
          `Invalid document type(s) for your account: ${invalidTypes.join(
            ", ",
          )}. Allowed: ${allowed.join(", ")}`,
        ),
      );
    }

    const type =
      user.account_type === AccountType.CLIENT
        ? VerificationType.BACKGROUND
        : VerificationType.IDENTITY;

    const existing = await this.documentRepo.findByUserId(input.userId);
    if (existing) {
      if (existing.verification_status === VerificationStatus.VERIFIED) {
        return ResponseBuilder.error(
          createConflictError("Your documents are already verified"),
        );
      }
      if (existing.verification_status === VerificationStatus.PENDING) {
        return ResponseBuilder.error(
          createConflictError("Your documents are already under review"),
        );
      }
    }

    const submitted = (
      existing ?? emptyUserDocument(input.userId)
    ).submitDocuments(docs, types, type);

    const saved =
      existing?.id != null
        ? await this.documentRepo.updateFromPersistence(existing.id, submitted)
        : await this.documentRepo.createDomain(submitted.snapshot());

    const [document, badge] = [
      saved,
      await this.badgeRepo.findByUserId(input.userId),
    ];
    const data = buildVerificationView(document, badge, user, new Date());
    return ResponseBuilder.success(data, "Documents submitted for review");
  }
}
