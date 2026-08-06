import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AccountLinkRepository } from "@/infrastructure/database/account-link/account-link.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AccountLinkType } from "@/common";

export interface RecordAccountLinkInput {
  userId: string;
  linkType: AccountLinkType;
  linkValue: string;
}

export interface RecordAccountLinkData {
  recorded: boolean;
  userId: string;
  linkType: AccountLinkType;
  linkValue: string;
}

/**
 * Internal service that fingerprints a user by email, phone, device or IP.
 * Called on login/registration so duplicate accounts can later be detected.
 */
@Injectable()
export class RecordAccountLinkUseCase {
  private readonly logger = new StructuredLogger(RecordAccountLinkUseCase.name);

  constructor(private readonly linkRepo: AccountLinkRepository) {}

  async execute(
    data: RecordAccountLinkInput,
  ): Promise<IApiResponse<RecordAccountLinkData>> {
    try {
      const value = data.linkValue.trim().toLowerCase();
      if (!value) {
        return ResponseBuilder.error("Link value is required");
      }

      const existing = await this.linkRepo.findExisting(
        data.userId,
        data.linkType,
        value,
      );

      if (existing) {
        await this.linkRepo.touchLink(data.userId, data.linkType, value);
        return ResponseBuilder.success({
          recorded: true,
          userId: data.userId,
          linkType: data.linkType,
          linkValue: value,
        });
      }

      await this.linkRepo.createLink(data.userId, data.linkType, value);

      this.logger.debug("Account link recorded", {
        userId: data.userId,
        linkType: data.linkType,
      });

      return ResponseBuilder.success({
        recorded: true,
        userId: data.userId,
        linkType: data.linkType,
        linkValue: value,
      });
    } catch (error) {
      this.logger.error("Record account link failed", error);
      return ResponseBuilder.internalError("Failed to record account link");
    }
  }
}
