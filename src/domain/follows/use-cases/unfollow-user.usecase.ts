import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FollowRepository } from "@/infrastructure/database/follows/follow.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UnfollowUserData } from "../interface/follows.interface";

interface UnfollowUserInput {
  followerId: string;
  followedId: string;
}

@Injectable()
export class UnfollowUserUseCase {
  private readonly logger = new StructuredLogger(UnfollowUserUseCase.name);

  constructor(
    private readonly followRepo: FollowRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    data: UnfollowUserInput,
  ): Promise<IApiResponse<UnfollowUserData>> {
    try {
      if (data.followerId === data.followedId) {
        return ResponseBuilder.success(
          { message: "Nothing to unfollow" },
          "Unfollowed",
        );
      }

      const target = await this.userRepo.findByIdDomain(data.followedId);
      if (!target) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const existing = await this.followRepo.findByFollowerAndFollowed(
        data.followerId,
        data.followedId,
      );
      if (!existing) {
        return ResponseBuilder.success(
          { message: "Not following this user" },
          "Unfollowed",
        );
      }

      await this.followRepo.removeDomain(existing);

      this.logger.info("User unfollowed", {
        followerId: data.followerId,
        followedId: data.followedId,
      });

      return ResponseBuilder.success(
        { message: "User unfollowed" },
        "Unfollowed",
      );
    } catch (error) {
      this.logger.error("Unfollow user failed", error);
      return ResponseBuilder.internalError("Failed to unfollow user");
    }
  }
}
