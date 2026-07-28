import { Module } from "@nestjs/common";
import { GetUserUseCase } from "./use-cases/get-user.usecase";
import { GetCurrentUserUseCase } from "./use-cases/get-current-user.usecase";
import { UpdateUserUseCase } from "./use-cases/update-user.usecase";
import { GetUserByEmailUseCase } from "./use-cases/get-user-by-email.usecase";
import { GetAllUsersUseCase } from "./use-cases/get-all-users.usecase";
import { SuspendUserUseCase } from "./use-cases/suspend-user.usecase";
import { ActivateUserUseCase } from "./use-cases/activate-user.usecase";
import { ListInviteesUseCase } from "./use-cases/list-invitees.usecase";

const useCases = [
  GetUserUseCase,
  GetCurrentUserUseCase,
  UpdateUserUseCase,
  GetUserByEmailUseCase,
  GetAllUsersUseCase,
  SuspendUserUseCase,
  ActivateUserUseCase,
  ListInviteesUseCase,
];

@Module({
  providers: [...useCases],
  exports: [...useCases],
})
export class UserModule {}
