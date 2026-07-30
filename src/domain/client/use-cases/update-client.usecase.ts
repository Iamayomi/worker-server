import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ClientData,
  ClientProps,
} from "../interface/client.interface";
import { UpdateClientDto } from "@/presentation/client/dto/client.dto";

/**
 * UpdateClientUseCase
 * Handles updating the authenticated client's profile fields
 * Applies partial updates to the client entity and persists changes
 */
@Injectable()
export class UpdateClientUseCase {
  private readonly logger = new StructuredLogger(
    UpdateClientUseCase.name,
  );

  constructor(
    private readonly clientRepo: ClientRepository,
  ) {}

  async execute(
    data: UpdateClientDto & { userId: string },
  ): Promise<IApiResponse<ClientData>> {
    try {
      const profile = await this.clientRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Client", "userId"),
        );
      }

      const patch: Partial<ClientProps> = {};
      if (data.companyName !== undefined) patch.company_name = data.companyName;
      if (data.industry !== undefined) patch.industry = data.industry;
      if (data.companySize !== undefined) patch.company_size = data.companySize;
      if (data.website !== undefined) patch.website = data.website;
      if (data.country !== undefined) patch.country = data.country;
      if (data.companyDescription !== undefined)
        patch.company_description = data.companyDescription;
      if (data.logoUrl !== undefined) patch.logo_url = data.logoUrl;
      if (data.contactFirstName !== undefined)
        patch.contact_first_name = data.contactFirstName;
      if (data.contactLastName !== undefined)
        patch.contact_last_name = data.contactLastName;
      if (data.phone !== undefined) patch.phone = data.phone;

      const updated = profile.update(patch);
      const saved = await this.clientRepo.save(updated);
      return ResponseBuilder.success(
        saved.toJSON(),
        "Client profile updated successfully",
      );
    } catch (error) {
      this.logger.error("Update client profile failed", error);
      return ResponseBuilder.internalError("Failed to update client profile");
    }
  }
}
