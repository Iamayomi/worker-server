import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Request } from "express";
import { GetUserUseCase } from "@/domain/user/use-cases/get-user.usecase";
import { GetCurrentUserUseCase } from "@/domain/user/use-cases/get-current-user.usecase";
import { ListInviteesUseCase } from "@/domain/user/use-cases/list-invitees.usecase";
import { ListUsersUseCase } from "@/domain/user/use-cases/list-users.usecase";
import { DeleteAccountUseCase } from "@/domain/user/use-cases/delete-account.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import {
  GetUserDto,
  ListInviteesQueryDto,
  ListUsersQueryDto,
} from "./dto/user.dto";

@ApiTags("Users")
@Controller("users")
export class UserController {
  constructor(
    private readonly getUserUseCase: GetUserUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly listInviteesUseCase: ListInviteesUseCase,
    private readonly listUsersUseCase: ListUsersUseCase,
    private readonly deleteAccountUseCase: DeleteAccountUseCase,
  ) {}

  @Get("me")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get current user profile",
    description:
      "Returns the authenticated user's profile including account details and preferences.",
  })
  async getMe(@Req() req: Request) {
    return this.getCurrentUserUseCase.execute({ userId: req.user.userId });
  }

  @Get("me/invitees")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List users I invited",
    description:
      "Returns a paginated list of users that were invited by the authenticated user.",
  })
  async getMyInvitees(
    @Req() req: Request,
    @Query() query: ListInviteesQueryDto,
  ) {
    return this.listInviteesUseCase.execute({
      userId: req.user.userId,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    });
  }

  @Get()
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "List users (admin only)",
    description:
      "Returns a paginated list of all users, optionally filtered by email. Restricted to admin roles.",
  })
  async listUsers(@Query() query: ListUsersQueryDto) {
    return this.listUsersUseCase.execute({
      email: query.email,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    });
  }

  @Delete(":id")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Delete a user (super admin only)",
    description:
      "Soft-deletes the specified user's account and associated data. Restricted to super admins.",
  })
  async deleteUser(@Param() params: GetUserDto) {
    return this.deleteAccountUseCase.execute({ userId: params.id });
  }

  @Get(":id")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get user by ID",
    description: "Returns a user's public profile by their unique identifier.",
  })
  async getUser(@Param() id: GetUserDto) {
    return this.getUserUseCase.execute(id);
  }
}
