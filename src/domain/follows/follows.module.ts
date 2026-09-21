import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import {
  FollowUserUseCase,
  UnfollowUserUseCase,
  GetFollowStatusUseCase,
  ListFollowingUseCase,
  ListFollowersUseCase,
  AdminRemoveFollowerUseCase,
  SuggestFollowsUseCase,
} from "./use-cases";

const useCases = [
  FollowUserUseCase,
  UnfollowUserUseCase,
  GetFollowStatusUseCase,
  ListFollowingUseCase,
  ListFollowersUseCase,
  AdminRemoveFollowerUseCase,
  SuggestFollowsUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class FollowsModule {}
