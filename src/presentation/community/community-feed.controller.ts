import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { Public, HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  GetCommunityFeedUseCase,
  GetTrendingPostsUseCase,
} from "@/domain/community/use-cases";
import { FeedQueryDto } from "./dto/feed.dto";

@ApiTags("Community Feed")
@Controller("community-feed")
export class CommunityFeedController {
  constructor(
    private readonly getFeed: GetCommunityFeedUseCase,
    private readonly trendingPosts: GetTrendingPostsUseCase,
  ) {}

  @Get()
  @UseGuards(BearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Personalized community feed" })
  async feed(@Query() query: FeedQueryDto, @HttpUser() user: UserContext) {
    return this.getFeed.execute({
      userId: user.userId,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
      type: query.type,
      sort: query.sort,
    });
  }

  @Public()
  @Get("trending")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Trending community posts" })
  async trending(@Query() query: FeedQueryDto, @HttpUser() user?: UserContext) {
    return this.trendingPosts.execute({
      page: query.page ?? 1,
      limit: query.limit ?? 10,
      viewerId: user?.userId,
    });
  }
}
