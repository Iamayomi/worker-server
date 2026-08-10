import {
  Controller,
  Get,
  Patch,
  Post,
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
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import {
  AdminListCommunitiesUseCase,
  AdminUpdateCommunityStatusUseCase,
  AdminDeleteCommunityUseCase,
  AdminTransferOwnershipUseCase,
  AdminBanMemberUseCase,
} from "@/domain/community/use-cases";
import {
  AdminListCommunitiesQueryDto,
  AdminCommunityIdParamsDto,
  AdminStatusDto,
  AdminTransferOwnershipDto,
  AdminBanMemberParamsDto,
} from "./dto/admin.dto";

@ApiTags("Community Admin")
@Controller("admin/communities")
@UseGuards(BearerTokenGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@ApiBearerAuth()
export class CommunityAdminController {
  constructor(
    private readonly adminList: AdminListCommunitiesUseCase,
    private readonly adminUpdateStatus: AdminUpdateCommunityStatusUseCase,
    private readonly adminDelete: AdminDeleteCommunityUseCase,
    private readonly adminTransferOwnership: AdminTransferOwnershipUseCase,
    private readonly adminBanMember: AdminBanMemberUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List all communities (admin only)" })
  async list(@Query() query: AdminListCommunitiesQueryDto) {
    return this.adminList.execute({
      page: query.page ?? 1,
      limit: query.limit ?? 10,
      search: query.search,
      status: query.status,
    });
  }

  @Patch(":communityId/status")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update community status (admin only)" })
  @ApiBody({ type: AdminStatusDto })
  async updateStatus(
    @Param() params: AdminCommunityIdParamsDto,
    @Body() dto: AdminStatusDto,
  ) {
    return this.adminUpdateStatus.execute({
      communityId: params.communityId,
      status: dto.status,
    });
  }

  @Delete(":communityId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a community (admin only)" })
  async remove(@Param() params: AdminCommunityIdParamsDto) {
    return this.adminDelete.execute({ communityId: params.communityId });
  }

  @Post(":communityId/transfer")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Transfer community ownership (admin only)" })
  @ApiBody({ type: AdminTransferOwnershipDto })
  async transfer(
    @Param() params: AdminCommunityIdParamsDto,
    @Body() dto: AdminTransferOwnershipDto,
  ) {
    return this.adminTransferOwnership.execute({
      communityId: params.communityId,
      newOwnerId: dto.newOwnerId,
    });
  }

  @Post(":communityId/members/:userId/ban")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Ban a member from a community (admin only)" })
  async banMember(@Param() params: AdminBanMemberParamsDto) {
    return this.adminBanMember.execute({
      communityId: params.communityId,
      userId: params.userId,
    });
  }
}
