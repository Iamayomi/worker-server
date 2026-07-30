import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { GetFeedUseCase } from "@/domain/community/use-cases/get-feed.usecase";
import { FeedQueryDto } from "../dto/community.dto";

@ApiTags("Feed")
@Controller("feed")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class FeedController {
  constructor(private readonly getFeedUseCase: GetFeedUseCase) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get personalized feed from user's communities" })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  async getFeed(@HttpUser() user: UserContext, @Query() query: FeedQueryDto) {
    return this.getFeedUseCase.execute({
      userId: user.userId,
      page: query.page,
      limit: query.limit,
    });
  }
}
