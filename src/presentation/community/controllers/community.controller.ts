import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiBody,
} from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import { Public } from "@/common/decorators/auth.decorator";
import { CreateCommunityUseCase } from "@/domain/community/use-cases/create-community.usecase";
import { GetCommunityUseCase } from "@/domain/community/use-cases/get-community.usecase";
import { ListCommunitiesUseCase } from "@/domain/community/use-cases/list-communities.usecase";
import { UpdateCommunityUseCase } from "@/domain/community/use-cases/update-community.usecase";
import { DeleteCommunityUseCase } from "@/domain/community/use-cases/delete-community.usecase";
import { JoinCommunityUseCase } from "@/domain/community/use-cases/join-community.usecase";
import { LeaveCommunityUseCase } from "@/domain/community/use-cases/leave-community.usecase";
import {
  CreateCommunityDto,
  UpdateCommunityDto,
  CommunityIdParamsDto,
} from "../dto/community.dto";

@ApiTags("Communities")
@Controller("communities")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class CommunityController {
  constructor(
    private readonly createCommunityUseCase: CreateCommunityUseCase,
    private readonly getCommunityUseCase: GetCommunityUseCase,
    private readonly listCommunitiesUseCase: ListCommunitiesUseCase,
    private readonly updateCommunityUseCase: UpdateCommunityUseCase,
    private readonly deleteCommunityUseCase: DeleteCommunityUseCase,
    private readonly joinCommunityUseCase: JoinCommunityUseCase,
    private readonly leaveCommunityUseCase: LeaveCommunityUseCase,
  ) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List public communities" })
  async list() {
    return this.listCommunitiesUseCase.execute();
  }

  @Public()
  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get community by ID" })
  async get(@Param() params: CommunityIdParamsDto) {
    return this.getCommunityUseCase.execute({ id: params.id });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a community" })
  @ApiBody({ type: CreateCommunityDto })
  async create(@Body() dto: CreateCommunityDto, @HttpUser() user: UserContext) {
    return this.createCommunityUseCase.execute({
      ...dto,
      createdBy: user.userId,
    });
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update community" })
  @ApiBody({ type: UpdateCommunityDto })
  async update(
    @Param() params: CommunityIdParamsDto,
    @Body() dto: UpdateCommunityDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateCommunityUseCase.execute({
      ...dto,
      id: params.id,
      userId: user.userId,
    });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete community" })
  async delete(
    @Param() params: CommunityIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deleteCommunityUseCase.execute({
      id: params.id,
      userId: user.userId,
    });
  }

  @Post(":id/join")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Join a community" })
  async join(
    @Param() params: CommunityIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.joinCommunityUseCase.execute({
      communityId: params.id,
      userId: user.userId,
    });
  }

  @Post(":id/leave")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Leave a community" })
  async leave(
    @Param() params: CommunityIdParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.leaveCommunityUseCase.execute({
      communityId: params.id,
      userId: user.userId,
    });
  }
}
