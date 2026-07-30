import { Controller, Get, Delete, Param, Query, Req, UseGuards, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Request } from "express";
import { GetUserUseCase } from "@/domain/user/use-cases/get-user.usecase";
import { GetCurrentUserUseCase } from "@/domain/user/use-cases/get-current-user.usecase";
import { ListInviteesUseCase } from "@/domain/user/use-cases/list-invitees.usecase";
import { DeleteAccountUseCase } from "@/domain/user/use-cases/delete-account.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { GetUserDto, ListInviteesQueryDto } from "./dto/user.dto";

@ApiTags("Users")
@Controller("users")
export class UserController {
  constructor(
    private readonly getUserUseCase: GetUserUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly listInviteesUseCase: ListInviteesUseCase,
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

  @Delete("me")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Delete my account",
    description: "Permanently deletes the authenticated user's account and associated data.",
  })
  async deleteAccount(@Req() req: Request) {
    return this.deleteAccountUseCase.execute({ userId: req.user.userId });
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
