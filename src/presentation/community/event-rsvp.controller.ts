import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from "@nestjs/swagger";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { HttpUser } from "@/common/decorators/auth.decorator";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";
import {
  RsvpToEventUseCase,
  ListEventRsvpsUseCase,
} from "@/domain/community/use-cases";
import { EventIdParamsDto, RsvpDto, ListRsvpsQueryDto } from "./dto/event.dto";

@ApiTags("Event RSVPs")
@Controller("events")
@UseGuards(BearerTokenGuard)
export class EventRsvpController {
  constructor(
    private readonly rsvpToEvent: RsvpToEventUseCase,
    private readonly listRsvps: ListEventRsvpsUseCase,
  ) {}

  @Post(":eventId/rsvp")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "RSVP to an event" })
  @ApiBody({ type: RsvpDto })
  async rsvp(
    @Param() params: EventIdParamsDto,
    @Body() dto: RsvpDto,
    @HttpUser() user: UserContext,
  ) {
    return this.rsvpToEvent.execute({
      eventId: params.eventId,
      userId: user.userId,
      response: dto.response,
    });
  }

  @Get(":eventId/rsvps")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List RSVPs for an event" })
  async list(
    @Param() params: EventIdParamsDto,
    @Query() query: ListRsvpsQueryDto,
    @HttpUser() user: UserContext,
  ) {
    return this.listRsvps.execute({
      eventId: params.eventId,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      response: query.response,
      viewerId: user.userId,
      roles: user.roles,
    });
  }
}
