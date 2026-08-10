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
  CreateCommunityEventUseCase,
  ListCommunityEventsUseCase,
  GetCommunityEventUseCase,
  UpdateCommunityEventUseCase,
  CancelCommunityEventUseCase,
  DeleteCommunityEventUseCase,
} from "@/domain/community/use-cases";
import {
  CreateCommunityEventDto,
  UpdateCommunityEventDto,
  CommunityEventParamsDto,
  ListEventsQueryDto,
} from "./dto/event.dto";
import { CommunityIdParamsDto } from "./dto/community.dto";

@ApiTags("Community Events")
@Controller("communities/:communityId/events")
@UseGuards(BearerTokenGuard)
export class CommunityEventsController {
  constructor(
    private readonly createEvent: CreateCommunityEventUseCase,
    private readonly listEvents: ListCommunityEventsUseCase,
    private readonly getEvent: GetCommunityEventUseCase,
    private readonly updateEvent: UpdateCommunityEventUseCase,
    private readonly cancelEvent: CancelCommunityEventUseCase,
    private readonly deleteEvent: DeleteCommunityEventUseCase,
  ) {}

  @Public()
  @Get()
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "List events in a community" })
  async list(
    @Param() params: CommunityIdParamsDto,
    @Query() query: ListEventsQueryDto,
    @HttpUser() user?: UserContext,
  ) {
    return this.listEvents.execute({
      communityId: params.communityId,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
      upcoming: query.upcoming,
      past: query.past,
      status: query.status,
      viewerId: user?.userId,
      roles: user?.roles,
    });
  }

  @Public()
  @Get(":eventId")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get an event in a community" })
  async get(
    @Param() params: CommunityEventParamsDto,
    @HttpUser() user?: UserContext,
  ) {
    return this.getEvent.execute({
      communityId: params.communityId,
      eventId: params.eventId,
      viewerId: user?.userId,
      roles: user?.roles,
    });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create an event in a community (members only)" })
  @ApiBody({ type: CreateCommunityEventDto })
  async create(
    @Param() params: CommunityIdParamsDto,
    @Body() dto: CreateCommunityEventDto,
    @HttpUser() user: UserContext,
  ) {
    return this.createEvent.execute({
      communityId: params.communityId,
      title: dto.title,
      description: dto.description,
      eventType: dto.eventType,
      location: dto.location,
      meetLink: dto.meetLink,
      startsAt: new Date(dto.startsAt),
      endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
      maxAttendees: dto.maxAttendees,
      organizerId: user.userId,
      roles: user.roles,
    });
  }

  @Patch(":eventId")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update an event (organizer or admin only)" })
  @ApiBody({ type: UpdateCommunityEventDto })
  async update(
    @Param() params: CommunityEventParamsDto,
    @Body() dto: UpdateCommunityEventDto,
    @HttpUser() user: UserContext,
  ) {
    return this.updateEvent.execute({
      communityId: params.communityId,
      eventId: params.eventId,
      title: dto.title,
      description: dto.description,
      eventType: dto.eventType,
      location: dto.location,
      meetLink: dto.meetLink,
      startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
      endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
      maxAttendees: dto.maxAttendees,
      actorId: user.userId,
      roles: user.roles,
    });
  }

  @Post(":eventId/cancel")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Cancel an event (organizer or admin only)" })
  async cancel(
    @Param() params: CommunityEventParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.cancelEvent.execute({
      communityId: params.communityId,
      eventId: params.eventId,
      actorId: user.userId,
      roles: user.roles,
    });
  }

  @Delete(":eventId")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Delete an event (organizer or admin only)" })
  async remove(
    @Param() params: CommunityEventParamsDto,
    @HttpUser() user: UserContext,
  ) {
    return this.deleteEvent.execute({
      communityId: params.communityId,
      eventId: params.eventId,
      actorId: user.userId,
      roles: user.roles,
    });
  }
}
