import {
  Controller,
  Post,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import {
  AdminRemovePostUseCase,
  AdminRemoveCommentUseCase,
  AdminCancelEventUseCase,
} from "@/domain/community/use-cases";
import {
  AdminPostIdParamsDto,
  AdminCommentIdParamsDto,
  AdminEventIdParamsDto,
} from "./dto/admin.dto";

@ApiTags("Community Admin")
@Controller("admin")
@UseGuards(BearerTokenGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@ApiBearerAuth()
export class CommunityAdminContentController {
  constructor(
    private readonly adminRemovePost: AdminRemovePostUseCase,
    private readonly adminRemoveComment: AdminRemoveCommentUseCase,
    private readonly adminCancelEvent: AdminCancelEventUseCase,
  ) {}

  @Post("posts/:postId/remove")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Remove a community post (admin only)" })
  async removePost(@Param() params: AdminPostIdParamsDto) {
    return this.adminRemovePost.execute({ postId: params.postId });
  }

  @Post("comments/:commentId/remove")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Remove a community comment (admin only)" })
  async removeComment(@Param() params: AdminCommentIdParamsDto) {
    return this.adminRemoveComment.execute({ commentId: params.commentId });
  }

  @Post("events/:eventId/cancel")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Cancel a community event (admin only)" })
  async cancelEvent(@Param() params: AdminEventIdParamsDto) {
    return this.adminCancelEvent.execute({ eventId: params.eventId });
  }
}
