import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserBlockRepository } from "@/infrastructure/database/safety/user-block.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { BlockUserData } from "../interface/safety.interface";

interface UnblockUserInput {
  blockerId: string;
  blockedId: string;
}

@Injectable()
export class UnblockUserUseCase {
  private readonly logger = new StructuredLogger(UnblockUserUseCase.name);

  constructor(private readonly blockRepo: UserBlockRepository) {}

  async execute(data: UnblockUserInput): Promise<IApiResponse<BlockUserData>> {
    try {
      const block = await this.blockRepo.findByBlockerAndBlocked(
        data.blockerId,
        data.blockedId,
      );
      if (!block) {
        return ResponseBuilder.error(createNotFoundError("Block", "user"));
      }

      await this.blockRepo.removeDomain(block);

      this.logger.info("User unblocked", {
        blockerId: data.blockerId,
        blockedId: data.blockedId,
      });

      return ResponseBuilder.success(
        { block: block.toJSON() },
        "User unblocked",
      );
    } catch (error) {
      this.logger.error("Unblock user failed", error);
      return ResponseBuilder.internalError("Failed to unblock user");
    }
  }
}
