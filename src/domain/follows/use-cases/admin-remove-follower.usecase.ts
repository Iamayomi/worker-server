import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FollowRepository } from "@/infrastructure/database/follows/follow.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UnfollowUserData } from "../interface/follows.interface";

interface AdminRemoveFollowerInput {
  followedUserId: string;
  followerId: string;
}

@Injectable()
export class AdminRemoveFollowerUseCase {
  private readonly logger = new StructuredLogger(
    AdminRemoveFollowerUseCase.name,
  );

  constructor(private readonly followRepo: FollowRepository) {}

  async execute(
    data: AdminRemoveFollowerInput,
  ): Promise<IApiResponse<UnfollowUserData>> {
    try {
      const existing = await this.followRepo.findByFollowerAndFollowed(
        data.followerId,
        data.followedUserId,
      );
      if (!existing) {
        return ResponseBuilder.error(
          createNotFoundError("Follow relationship", "followerId"),
        );
      }

      await this.followRepo.removeDomain(existing);

      this.logger.info("Admin removed a follower", {
        adminNote: true,
        followerId: data.followerId,
        followedUserId: data.followedUserId,
      });

      return ResponseBuilder.success(
        { message: "Follower removed" },
        "Follower removed",
      );
    } catch (error) {
      this.logger.error("Admin remove follower failed", error);
      return ResponseBuilder.internalError("Failed to remove follower");
    }
  }
}
