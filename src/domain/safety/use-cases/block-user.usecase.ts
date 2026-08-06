import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserBlockRepository } from "@/infrastructure/database/safety/user-block.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UserBlock } from "../entities/user-block.entity";
import { BlockUserData } from "../interface/safety.interface";

interface BlockUserInput {
  blockerId: string;
  blockedId: string;
  reason?: string;
}

@Injectable()
export class BlockUserUseCase {
  private readonly logger = new StructuredLogger(BlockUserUseCase.name);

  constructor(
    private readonly blockRepo: UserBlockRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(data: BlockUserInput): Promise<IApiResponse<BlockUserData>> {
    try {
      if (data.blockerId === data.blockedId) {
        return ResponseBuilder.error(
          createBadRequestError("You cannot block yourself"),
        );
      }

      const target = await this.userRepo.findByIdDomain(data.blockedId);
      if (!target) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const existing = await this.blockRepo.findByBlockerAndBlocked(
        data.blockerId,
        data.blockedId,
      );
      if (existing) {
        return ResponseBuilder.success(
          { block: existing.toJSON(), message: "User is already blocked" },
          "User already blocked",
        );
      }

      const block = await this.blockRepo.createFromDomain(
        UserBlock.create({
          blocker_id: data.blockerId,
          blocked_id: data.blockedId,
          reason: data.reason?.trim() || undefined,
        }),
      );

      this.logger.info("User blocked", {
        blockerId: data.blockerId,
        blockedId: data.blockedId,
      });

      return ResponseBuilder.success({ block: block.toJSON() }, "User blocked");
    } catch (error) {
      this.logger.error("Block user failed", error);
      return ResponseBuilder.internalError("Failed to block user");
    }
  }
}
