import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import {
  UserFollow,
  FollowRepository,
} from "@/infrastructure/database/follows";
import {
  FollowUserUseCase,
  UnfollowUserUseCase,
  GetFollowStatusUseCase,
  ListFollowingUseCase,
  ListFollowersUseCase,
  AdminRemoveFollowerUseCase,
} from "./use-cases";

const useCases = [
  FollowUserUseCase,
  UnfollowUserUseCase,
  GetFollowStatusUseCase,
  ListFollowingUseCase,
  ListFollowersUseCase,
  AdminRemoveFollowerUseCase,
];

@Module({
  imports: [InfrastructureModule, TypeOrmModule.forFeature([UserFollow])],
  providers: [...useCases, FollowRepository],
  exports: [...useCases, FollowRepository],
})
export class FollowsModule {}
