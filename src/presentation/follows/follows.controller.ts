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
import { AdminRemoveFollowerUseCase } from "@/domain/follows/use-cases/admin-remove-follower.usecase";
import { SuggestFollowsUseCase } from "@/domain/follows/use-cases/suggest-follows.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { Public, HttpUserId } from "@/common/decorators/auth.decorator";
import {
  FollowedUserIdParamDto,
  ListFollowsQueryDto,
  UserIdParamDto,
  RemoveFollowerParamsDto,
} from "./dto";

@ApiTags("Follows")
@Controller("follows")
@UseGuards(BearerTokenGuard, RolesGuard)
@ApiBearerAuth()
export class FollowsController {
  constructor(
    private readonly followUserUseCase: FollowUserUseCase,
    private readonly unfollowUserUseCase: UnfollowUserUseCase,
    private readonly getFollowStatusUseCase: GetFollowStatusUseCase,
    private readonly listFollowingUseCase: ListFollowingUseCase,
    private readonly listFollowersUseCase: ListFollowersUseCase,
    private readonly adminRemoveFollowerUseCase: AdminRemoveFollowerUseCase,
    private readonly suggestFollowsUseCase: SuggestFollowsUseCase,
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

  @Get("suggestions")
  @ApiOperation({
    summary: "Get connection suggestions",
    description: `
    **People You May Know**

    Returns users the authenticated user may want to connect with, ranked by a
    match score: mutual connections, shared work experience, location, skills
    and industry. Self, already-followed and blocked users are excluded.

    **Error Handling:**
    - \`401\`: Missing or invalid bearer token
    - \`500\`: Internal server error
    `,
  })
  async suggestFollows(
    @Req() req: Request,
    @Query() query: ListFollowsQueryDto,
  ) {
    return this.suggestFollowsUseCase.execute({
      userId: req.user.userId,
      search: query.search,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Get("status/:followedUserId")
  @Public()
  @ApiOperation({
    summary: "Get follow status for a user",
    description: `
    **Follow Status Flow**

    Returns whether the authenticated user follows the target user, plus the
    target's follower and following counts. Public — works without a token
    (isFollowing will be false).

    **Error Handling:**
    - \`500\`: Internal server error
    `,
  })
  async getFollowStatus(
    @HttpUserId() userId: string | undefined,
    @Param() params: FollowedUserIdParamDto,
  ) {
    return this.getFollowStatusUseCase.execute({
      userId,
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

  @Get("users/:userId/followers")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "List a user's followers (admin)",
    description: `
    **Admin Followers List**

    Returns the users following the target user, paginated. Admin only.
    `,
  })
  async listUserFollowers(
    @Param() params: UserIdParamDto,
    @Query() query: ListFollowsQueryDto,
  ) {
    return this.listFollowersUseCase.execute({
      userId: params.userId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Get("users/:userId/following")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "List users a user follows (admin)",
    description: `
    **Admin Following List**

    Returns the users the target user follows, paginated. Admin only.
    `,
  })
  async listUserFollowing(
    @Param() params: UserIdParamDto,
    @Query() query: ListFollowsQueryDto,
  ) {
    return this.listFollowingUseCase.execute({
      userId: params.userId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    });
  }

  @Delete("users/:userId/followers/:followerId")
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiOperation({
    summary: "Remove a follower from a user (admin)",
    description: `
    **Admin Remove Follower**

    Removes the follow relationship where :followerId follows :userId. Admin only.
    `,
  })
  async removeUserFollower(@Param() params: RemoveFollowerParamsDto) {
    return this.adminRemoveFollowerUseCase.execute({
      followedUserId: params.userId,
      followerId: params.followerId,
    });
  }
}
