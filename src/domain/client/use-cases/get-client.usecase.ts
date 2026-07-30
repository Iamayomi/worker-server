import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ClientData } from "../interface/client.interface";

/**
 * GetClientUseCase
 * Handles retrieval of the authenticated client's profile
 * Looks up the client profile by userId from the auth context
 */
@Injectable()
export class GetClientUseCase {
  private readonly logger = new StructuredLogger(GetClientUseCase.name);

  constructor(private readonly clientRepo: ClientRepository) {}

  async execute(data: { userId: string }): Promise<IApiResponse<ClientData>> {
    try {
      const profile = await this.clientRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }
      return ResponseBuilder.success(
        profile.toJSON(),
        "Client profile retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get client profile failed", error);
      return ResponseBuilder.internalError("Failed to retrieve client profile");
    }
  }
}
