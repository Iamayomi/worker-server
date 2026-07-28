import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Request } from "express";
import { GetUserUseCase } from "@/domain/user/use-cases/get-user.usecase";
import { GetCurrentUserUseCase } from "@/domain/user/use-cases/get-current-user.usecase";
import { UpdateUserUseCase } from "@/domain/user/use-cases/update-user.usecase";
import { ListInviteesUseCase } from "@/domain/user/use-cases/list-invitees.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UpdateUserDto, GetUserDto } from "./dto/user.dto";

@ApiTags("Users")
@Controller("users")
export class UserController {
  constructor(
    private readonly getUserUseCase: GetUserUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly updateUserUseCase: UpdateUserUseCase,
    private readonly listInviteesUseCase: ListInviteesUseCase,
  ) {}

  @Get("me")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get current user profile" })
  async getMe(@Req() req: Request) {
    return this.getCurrentUserUseCase.execute({ userId: req.user.userId });
  }

  @Get("me/invitees")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List users I invited" })
  async getMyInvitees(
    @Req() req: Request,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.listInviteesUseCase.execute({
      userId: req.user.userId,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
    });
  }

  @Patch("me")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update current user profile" })
  async updateMe(@Req() req: Request, @Body() dto: UpdateUserDto) {
    return this.updateUserUseCase.execute(req.user.userId, dto);
  }

  @Get(":id")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get user by ID" })
  async getUser(@Param() id: GetUserDto) {
    return this.getUserUseCase.execute(id);
  }
}
