import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Request } from "express";
import { FollowUserUseCase } from "@/domain/follows/use-cases/follow-user.usecase";
import { UnfollowUserUseCase } from "@/domain/follows/use-cases/unfollow-user.usecase";
import { GetFollowStatusUseCase } from "@/domain/follows/use-cases/get-follow-status.usecase";
import { ListFollowingUseCase } from "@/domain/follows/use-cases/list-following.usecase";
import { ListFollowersUseCase } from "@/domain/follows/use-cases/list-followers.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { FollowedUserIdParamDto, ListFollowsQueryDto } from "./dto";

@ApiTags("Follows")
@Controller("follows")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class FollowsController {
  constructor(
    private readonly followUserUseCase: FollowUserUseCase,
    private readonly unfollowUserUseCase: UnfollowUserUseCase,
    private readonly getFollowStatusUseCase: GetFollowStatusUseCase,
    private readonly listFollowingUseCase: ListFollowingUseCase,
    private readonly listFollowersUseCase: ListFollowersUseCase,
  ) {}

  @Post(":followedUserId")
  @ApiOperation({
    summary: "Follow a user",
    description: `
    **Follow Flow**

    Follows another user (talent, client or company). Following is generic —
    any authenticated user can follow any other user.

    - A user cannot follow themselves.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`400\`: Following yourself
    - \`404\`: Followed user not found
    - \`500\`: Internal server error
    `,
  })
  async followUser(
    @Req() req: Request,
    @Param() params: FollowedUserIdParamDto,
  ) {
    return this.followUserUseCase.execute({
      followerId: req.user.userId,
      followedId: params.followedUserId,
    });
  }

  @Delete(":followedUserId")
  @ApiOperation({
    summary: "Unfollow a user",
    description: `
    **Unfollow Flow**

    Removes the authenticated user's follow on another user.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`404\`: Followed user not found
    - \`500\`: Internal server error
    `,
  })
  async unfollowUser(
    @Req() req: Request,
    @Param() params: FollowedUserIdParamDto,
  ) {
    return this.unfollowUserUseCase.execute({
      followerId: req.user.userId,
      followedId: params.followedUserId,
    });
  }

  @Get("status/:followedUserId")
  @ApiOperation({
    summary: "Get follow status for a user",
    description: `
    **Follow Status Flow**

    Returns whether the authenticated user follows the target user, plus the
    target's follower and following counts.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`500\`: Internal server error
    `,
  })
  async getFollowStatus(
    @Req() req: Request,
    @Param() params: FollowedUserIdParamDto,
  ) {
    return this.getFollowStatusUseCase.execute({
      userId: req.user.userId,
      targetUserId: params.followedUserId,
    });
  }

  @Get("following")
  @ApiOperation({
    summary: "List users I follow",
    description: `
    **Following List**

    Returns the users the authenticated user follows, paginated.
    `,
  })
  async listFollowing(
    @Req() req: Request,
    @Query() query: ListFollowsQueryDto,
  ) {
    return this.listFollowingUseCase.execute({
      userId: req.user.userId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Get("followers")
  @ApiOperation({
    summary: "List my followers",
    description: `
    **Followers List**

    Returns the users following the authenticated user, paginated.
    `,
  })
  async listFollowers(
    @Req() req: Request,
    @Query() query: ListFollowsQueryDto,
  ) {
    return this.listFollowersUseCase.execute({
      userId: req.user.userId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }
}
