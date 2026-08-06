import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FollowRepository } from "@/infrastructure/database/follows/follow.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Follow } from "../entities/follow.entity";
import { FollowUserResponseData } from "../interface/follows.interface";

interface FollowUserInput {
  followerId: string;
  followedId: string;
}

@Injectable()
export class FollowUserUseCase {
  private readonly logger = new StructuredLogger(FollowUserUseCase.name);

  constructor(
    private readonly followRepo: FollowRepository,
    private readonly userRepo: UserRepository,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  async execute(
    data: FollowUserInput,
  ): Promise<IApiResponse<FollowUserResponseData>> {
    try {
      if (data.followerId === data.followedId) {
        return ResponseBuilder.error(
          createBadRequestError("You cannot follow yourself"),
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
      if (existing) {
        return ResponseBuilder.success(
          { follow: existing.toData(), message: "Already following" },
          "Already following",
        );
      }

      const follow = await this.followRepo.createFromDomain(
        Follow.create({
          follower_id: data.followerId,
          followed_id: data.followedId,
        }),
      );

      this.logger.info("User followed", {
        followerId: data.followerId,
        followedId: data.followedId,
      });

      await this.notifyFollowedUser(data.followerId, data.followedId);

      return ResponseBuilder.success(
        { follow: follow.toData() },
        "User followed",
      );
    } catch (error) {
      this.logger.error("Follow user failed", error);
      return ResponseBuilder.internalError("Failed to follow user");
    }
  }

  private async notifyFollowedUser(
    followerId: string,
    followedId: string,
  ): Promise<void> {
    try {
      const followerName = await this.followRepo.findDisplayName(followerId);
      const displayName = followerName ?? "Someone";
      await this.notificationHandler.createInAppNotification({
        userId: followedId,
        category: NotificationCategory.FOLLOW,
        title: "New follower",
        message: `${displayName} started following you`,
        metadata: { followerId, followedId, followerName: displayName },
      });
    } catch (error) {
      this.logger.error("Failed to notify followed user", error);
    }
  }
}
