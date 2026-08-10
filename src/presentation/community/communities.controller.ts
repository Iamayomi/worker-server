import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { Public, HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  CreateCommunityUseCase,
  ListCommunitiesUseCase,
  GetCommunityUseCase,
  UpdateCommunityUseCase,
  DeleteCommunityUseCase,
  JoinCommunityUseCase,
  LeaveCommunityUseCase,
  ListCommunityMembersUseCase,
  UpdateMemberRoleUseCase,
  RemoveMemberUseCase,
  BanMemberUseCase,
  UnbanMemberUseCase,
} from "@/domain/community/use-cases";
import {
  CreateCommunityDto,
  UpdateCommunityDto,
  CommunityIdOnlyParamsDto,
  MemberParamsDto,
  UpdateMemberRoleDto,
  ListCommunitiesQueryDto,
  ListMembersQueryDto,
} from "./dto/community.dto";

@ApiTags("Communities")
@Controller("communities")
@UseGuards(BearerTokenGuard)
export class CommunitiesController {
  constructor(
    private readonly createCommunity: CreateCommunityUseCase,
    private readonly listCommunities: ListCommunitiesUseCase,
    private readonly getCommunity: GetCommunityUseCase,
    private readonly updateCommunity: UpdateCommunityUseCase,
    private readonly deleteCommunity: DeleteCommunityUseCase,
    private readonly joinCommunity: JoinCommunityUseCase,
    private readonly leaveCommunity: LeaveCommunityUseCase,
    private readonly listMembers: ListCommunityMembersUseCase,
    private readonly updateMemberRole: UpdateMemberRoleUseCase,
    private readonly removeMemberUseCase: RemoveMemberUseCase,
    private readonly banMember: BanMemberUseCase,
    private readonly unbanMember: UnbanMemberUseCase,
  ) {}

  @Public()
  @Get()
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List public communities" })
  async list(
    @Query() query: ListCommunitiesQueryDto,
    @HttpUser() user?: UserContext,
  ) {
    return this.listCommunities.execute({
      page: query.page ?? 1,
      limit: query.limit ?? 10,
      search: query.search,
      viewerId: user?.userId,
    });
  }

  @Get("my")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List communities the current user has joined" })
  async listMine(
    @Query() query: ListCommunitiesQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.listCommunities.execute({
      page: query.page ?? 1,
      limit: query.limit ?? 10,
      search: query.search,
      viewerId: user.userId,
      myOnly: true,
    });
  }

  @Public()
  @Get(":id")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a community by id" })
  async get(
    @Param() params: CommunityIdOnlyParamsDto,
    @HttpUser() user?: UserContext,
  ) {
    return this.getCommunity.execute({
      communityId: params.id,
      viewerId: user?.userId,
      roles: user?.roles,
    });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create a community" })
  @ApiBody({ type: CreateCommunityDto })
  async create(@Body() dto: CreateCommunityDto, @HttpUser() user: UserContext) {
    return this.createCommunity.execute({
      ...dto,
      ownerId: user.userId,
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update a community (owner or admin only)" })
  @ApiBody({ type: UpdateCommunityDto })
  async update(
    @Param() params: CommunityIdOnlyParamsDto,
    @Body() dto: UpdateCommunityDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateCommunity.execute({
      communityId: params.id,
      actorId: user.userId,
      roles: user.roles,
      ...dto,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Delete a community (owner or admin only)" })
  async remove(
    @Param() params: CommunityIdOnlyParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deleteCommunity.execute({
      communityId: params.id,
      actorId: user.userId,
      roles: user.roles,
    });
  }

  @Post(":id/join")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Join a community" })
  async join(
    @Param() params: CommunityIdOnlyParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.joinCommunity.execute({
      communityId: params.id,
      userId: user.userId,
    });
  }

  @Post(":id/leave")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Leave a community" })
  async leave(
    @Param() params: CommunityIdOnlyParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.leaveCommunity.execute({
      communityId: params.id,
      userId: user.userId,
    });
  }

  @Get(":id/members")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List community members" })
  async members(
    @Param() params: CommunityIdOnlyParamsDto,
    @Query() query: ListMembersQueryDto,
  ) {
    return this.listMembers.execute({
      communityId: params.id,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      role: query.role,
    });
  }

  @Patch(":id/members/:userId/role")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update a member's role (admin only)" })
  @ApiBody({ type: UpdateMemberRoleDto })
  async memberRole(
    @Param() params: MemberParamsDto,
    @Body() dto: UpdateMemberRoleDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateMemberRole.execute({
      communityId: params.communityId,
      userId: params.userId,
      role: dto.role,
      actorId: user.userId,
      roles: user.roles,
    });
  }

  @Delete(":id/members/:userId")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Remove a member from a community (admin only)" })
  async removeMember(
    @Param() params: MemberParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.removeMemberUseCase.execute({
      communityId: params.communityId,
      userId: params.userId,
      actorId: user.userId,
      roles: user.roles,
    });
  }

  @Post(":id/members/:userId/ban")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Ban a member from a community (admin only)" })
  async ban(@Param() params: MemberParamsDto, @HttpUser() user: UserContext) {
    return this.banMember.execute({
      communityId: params.communityId,
      userId: params.userId,
      actorId: user.userId,
      roles: user.roles,
    });
  }

  @Post(":id/members/:userId/unban")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Unban a member in a community (admin only)" })
  async unban(@Param() params: MemberParamsDto, @HttpUser() user: UserContext) {
    return this.unbanMember.execute({
      communityId: params.communityId,
      userId: params.userId,
      actorId: user.userId,
      roles: user.roles,
    });
  }
}
