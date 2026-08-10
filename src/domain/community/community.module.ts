import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import {
  CommunityEntity,
  CommunityMemberEntity,
  CommunityPostEntity,
  CommunityCommentEntity,
  CommunityEventEntity,
  EventRsvpEntity,
  CommunityPostLikeEntity,
  CommunityRepository,
  CommunityMemberRepository,
  CommunityPostRepository,
  CommunityCommentRepository,
  CommunityEventRepository,
  EventRsvpRepository,
  CommunityPostLikeRepository,
} from "@/infrastructure/database/community";
import * as useCases from "./use-cases";
import { EventReminderScheduler } from "./schedulers/event-reminder.scheduler";
import { EventReminderProcessor } from "./event-reminder.processor";

const useCaseProviders = Object.values(useCases);

const repositoryProviders = [
  CommunityRepository,
  CommunityMemberRepository,
  CommunityPostRepository,
  CommunityCommentRepository,
  CommunityEventRepository,
  EventRsvpRepository,
  CommunityPostLikeRepository,
];

@Module({
  imports: [
    InfrastructureModule,
    TypeOrmModule.forFeature([
      CommunityEntity,
      CommunityMemberEntity,
      CommunityPostEntity,
      CommunityCommentEntity,
      CommunityEventEntity,
      EventRsvpEntity,
      CommunityPostLikeEntity,
    ]),
  ],
  providers: [
    ...useCaseProviders,
    ...repositoryProviders,
    EventReminderScheduler,
    EventReminderProcessor,
  ],
  exports: [...useCaseProviders, ...repositoryProviders],
})
export class CommunityModule {}
