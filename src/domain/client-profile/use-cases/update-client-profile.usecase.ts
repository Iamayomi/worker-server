import { Injectable } from "@nestjs/common";
import { AccountType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UpdateClientProfileDto } from "@/presentation/client-profile/dto/client-profile.dto";
import { ClientProfileData } from "../interface/client-profile.interface";
import type { ClientProfileProps } from "../interface/client-profile.interface";

/**
 * UpdateClientProfileUseCase
 * Updates the authenticated client's own profile fields.
 */
@Injectable()
export class UpdateClientProfileUseCase {
  private readonly logger = new StructuredLogger(
    UpdateClientProfileUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
  ) {}

  async execute(
    dto: UpdateClientProfileDto,
    userId: string,
  ): Promise<IApiResponse<ClientProfileData>> {
    try {
      const user = await this.userRepo.findByIdDomain(userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "userId"));
      }

      if (user.account_type !== AccountType.CLIENT) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Only client accounts can update a client profile",
          ),
        );
      }

      const profile = await this.clientProfileRepo.findByUserId(userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Client profile", "userId"),
        );
      }

      const patch: Partial<ClientProfileProps> = {};
      if (dto.companyName !== undefined) patch.company_name = dto.companyName;
      if (dto.industry !== undefined) patch.industry = dto.industry;
      if (dto.companySize !== undefined) patch.company_size = dto.companySize;
      if (dto.website !== undefined) patch.website = dto.website;
      if (dto.country !== undefined) patch.country = dto.country;
      if (dto.companyDescription !== undefined)
        patch.company_description = dto.companyDescription;
      if (dto.logoUrl !== undefined) patch.logo_url = dto.logoUrl;
      if (dto.contactFirstName !== undefined)
        patch.contact_first_name = dto.contactFirstName;
      if (dto.contactLastName !== undefined)
        patch.contact_last_name = dto.contactLastName;
      if (dto.phone !== undefined) patch.phone = dto.phone;

      const updated = await this.clientProfileRepo.save(profile.update(patch));

      this.logger.info("Client profile updated", { userId });

      return ResponseBuilder.success(
        updated.toJSON(),
        "Client profile updated successfully",
      );
    } catch (error) {
      this.logger.error("Update client profile failed", error);
      return ResponseBuilder.internalError("Failed to update client profile");
    }
  }
}
