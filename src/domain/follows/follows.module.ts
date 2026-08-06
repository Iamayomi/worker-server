import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import {
  UserFollowEntity,
  FollowRepository,
} from "@/infrastructure/database/follows";
import {
  FollowUserUseCase,
  UnfollowUserUseCase,
  GetFollowStatusUseCase,
  ListFollowingUseCase,
  ListFollowersUseCase,
} from "./use-cases";

const useCases = [
  FollowUserUseCase,
  UnfollowUserUseCase,
  GetFollowStatusUseCase,
  ListFollowingUseCase,
  ListFollowersUseCase,
];

@Module({
  imports: [InfrastructureModule, TypeOrmModule.forFeature([UserFollowEntity])],
  providers: [...useCases, FollowRepository],
  exports: [...useCases, FollowRepository],
})
export class FollowsModule {}
