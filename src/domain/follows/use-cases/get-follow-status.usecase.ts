import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FollowRepository } from "@/infrastructure/database/follows/follow.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GetFollowStatusData } from "../interface/follows.interface";

interface GetFollowStatusInput {
  userId?: string;
  targetUserId: string;
}

@Injectable()
export class GetFollowStatusUseCase {
  private readonly logger = new StructuredLogger(GetFollowStatusUseCase.name);

  constructor(private readonly followRepo: FollowRepository) {}

  async execute(
    data: GetFollowStatusInput,
  ): Promise<IApiResponse<GetFollowStatusData>> {
    try {
      const [followerCount, followingCount] = await Promise.all([
        this.followRepo.countFollowers(data.targetUserId),
        this.followRepo.countFollowing(data.targetUserId),
      ]);

      if (!data.userId || data.userId === data.targetUserId) {
        return ResponseBuilder.success({
          isFollowing: false,
          isFollowedBy: false,
          followerCount,
          followingCount,
        });
      }

      const [isFollowing, isFollowedBy] = await Promise.all([
        this.followRepo.existsFollow(data.userId, data.targetUserId),
        this.followRepo.existsFollow(data.targetUserId, data.userId),
      ]);

      return ResponseBuilder.success({
        isFollowing,
        isFollowedBy,
        followerCount,
        followingCount,
      });
    } catch (error) {
      this.logger.error("Get follow status failed", error);
      return ResponseBuilder.internalError("Failed to load follow status");
    }
  }
}
