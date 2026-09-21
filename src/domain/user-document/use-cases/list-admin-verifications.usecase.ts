import { Injectable } from "@nestjs/common";
import { UserDocumentRepository } from "@/infrastructure/database/user-document/user-document.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { VerificationStatus } from "@/common";
import type { AdminVerificationListData } from "../interface/verification.interface";

export interface ListAdminVerificationsInput {
  page: number;
  limit: number;
  status?: VerificationStatus;
}

/**
 * ListAdminVerificationsUseCase
 * Paginated backlog of document verifications for the admin review queue,
 * joined to the user's email / account type and display name, plus the
 * current badge state from the separate user_badges row. Includes cheap
 * per-status counts for the queue header.
 */
@Injectable()
export class ListAdminVerificationsUseCase {
  constructor(private readonly documentRepo: UserDocumentRepository) {}

  async execute(
    input: ListAdminVerificationsInput,
  ): Promise<IApiResponse<AdminVerificationListData>> {
    const page = Math.max(1, input.page);
    const limit = Math.min(100, Math.max(1, input.limit));

    const [paginated, statusCounts] = await Promise.all([
      this.documentRepo.findAdminPaginated({
        page,
        limit,
        status: input.status,
      }),
      this.documentRepo.countByStatus(),
    ]);

    const data: AdminVerificationListData = {
      items: paginated.items,
      total: paginated.total,
      statusCounts,
    };

    return ResponseBuilder.success(data, "Verifications retrieved");
  }
}
