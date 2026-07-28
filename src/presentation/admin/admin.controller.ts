import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { GetAllUsersUseCase } from "@/domain/user/use-cases/get-all-users.usecase";
import { SuspendUserUseCase } from "@/domain/user/use-cases/suspend-user.usecase";
import { ActivateUserUseCase } from "@/domain/user/use-cases/activate-user.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { GetUsersQueryDto, SuspendUserDto, UserIdParamsDto } from "./dto/admin.dto";

@ApiTags("Admin")
@Controller("admin")
@UseGuards(BearerTokenGuard, RolesGuard)
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN)
export class AdminController {
  constructor(
    private readonly getAllUsersUseCase: GetAllUsersUseCase,
    private readonly suspendUserUseCase: SuspendUserUseCase,
    private readonly activateUserUseCase: ActivateUserUseCase,
  ) {}

  @Get("users")
  @ApiOperation({ summary: "Get all users (admin)" })
  async getUsers(@Query() query: GetUsersQueryDto) {
    return this.getAllUsersUseCase.execute(query);
  }

  @Patch("users/:id/suspend")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Suspend a user" })
  async suspendUser(@Param() id: UserIdParamsDto, @Body() data: SuspendUserDto) {
    return this.suspendUserUseCase.execute(id.id, data);
  }

  @Patch("users/:id/activate")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Activate a suspended user" })
  async activateUser(@Param() id: UserIdParamsDto) {
    return this.activateUserUseCase.execute({ userId: id.id });
  }
}
