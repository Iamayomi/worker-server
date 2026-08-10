import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import { CommunityEventRepository } from "@/infrastructure/database/community/community-event.repository";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { FeedData, FeedItemData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export type FeedType = "posts" | "events" | "all";
export type FeedSort = "latest" | "trending";

export interface GetCommunityFeedInput {
  userId: string;
  page: number;
  limit: number;
  type?: FeedType;
  sort?: FeedSort;
}

@Injectable()
export class GetCommunityFeedUseCase {
  private readonly logger = new StructuredLogger(GetCommunityFeedUseCase.name);

  constructor(
    private readonly memberRepo: CommunityMemberRepository,
    private readonly postRepo: CommunityPostRepository,
    private readonly eventRepo: CommunityEventRepository,
  ) {}

  async execute(data: GetCommunityFeedInput): Promise<IApiResponse<FeedData>> {
    try {
      const communityIds = await this.memberRepo.listCommunityIdsForUser(
        data.userId,
      );

      const type = data.type ?? "all";
      const sort = data.sort ?? "latest";

      if (type === "posts") {
        const result =
          sort === "trending"
            ? await this.postRepo.listTrending(
                data.page,
                data.limit,
                data.userId,
              )
            : await this.postRepo.listByCommunityIds(
                communityIds,
                data.page,
                data.limit,
                data.userId,
              );
        const items: FeedItemData[] = result.posts.map(post => ({
          type: "post",
          post,
        }));
        return ResponseBuilder.success({
          items,
          pagination: buildPaginationMeta(result.total, data.page, data.limit),
        });
      }

      if (type === "events") {
        const result = await this.eventRepo.listByCommunityIds(communityIds, {
          page: data.page,
          limit: data.limit,
          upcoming: true,
          viewerId: data.userId,
        });
        const items: FeedItemData[] = result.events.map(event => ({
          type: "event",
          event,
        }));
        return ResponseBuilder.success({
          items,
          pagination: buildPaginationMeta(result.total, data.page, data.limit),
        });
      }

      // Combined: merge latest posts and upcoming events, sort by recency
      const [postsResult, eventsResult] = await Promise.all([
        this.postRepo.listByCommunityIds(
          communityIds,
          data.page,
          data.limit,
          data.userId,
        ),
        this.eventRepo.listByCommunityIds(communityIds, {
          page: data.page,
          limit: data.limit,
          upcoming: true,
          viewerId: data.userId,
        }),
      ]);

      const items: FeedItemData[] = [
        ...postsResult.posts.map(post => ({ type: "post" as const, post })),
        ...eventsResult.events.map(event => ({
          type: "event" as const,
          event,
        })),
      ];

      items.sort((a, b) => {
        const aTime = a.type === "post" ? a.post.createdAt : a.event.createdAt;
        const bTime = b.type === "post" ? b.post.createdAt : b.event.createdAt;
        return bTime.getTime() - aTime.getTime();
      });

      const merged = items.slice(0, data.limit);
      const total = postsResult.total + eventsResult.total;

      return ResponseBuilder.success({
        items: merged,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("Get community feed failed", error);
      return ResponseBuilder.error(createInternalError("Failed to load feed"));
    }
  }
}
