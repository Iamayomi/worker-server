import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { UploadModule } from "../upload/upload.module";
import { OtpUtil } from "@/common/utils/otp.util";
import { RolesUtil } from "@/common/utils/roles.util";
import { GetUserUseCase } from "./use-cases/get-user.usecase";
import { GetCurrentUserUseCase } from "./use-cases/get-current-user.usecase";
import { GetUserByEmailUseCase } from "./use-cases/get-user-by-email.usecase";
import { SuspendUserUseCase } from "./use-cases/suspend-user.usecase";
import { ActivateUserUseCase } from "./use-cases/activate-user.usecase";
import { ListInviteesUseCase } from "./use-cases/list-invitees.usecase";
import { ListAllInvitesUseCase } from "./use-cases/list-all-invites.usecase";
import { ListUsersUseCase } from "./use-cases/list-users.usecase";
import { GetAdminDashboardUseCase } from "./use-cases/get-admin-dashboard.usecase";
import { InviteTeamMemberUseCase } from "./use-cases/invite-team-member.usecase";
import { InviteUserUseCase } from "./use-cases/invite-user.usecase";
import { AddUserUseCase } from "./use-cases/add-user.usecase";
import { DeleteAccountUseCase } from "./use-cases/delete-account.usecase";
import { RestoreUserUseCase } from "./use-cases/restore-user.usecase";
import { UpdateUserUseCase } from "./use-cases/update-user.usecase";
import { UserPolicy } from "./policies/user.policy";

const useCases = [
  GetUserUseCase,
  GetCurrentUserUseCase,
  GetUserByEmailUseCase,
  SuspendUserUseCase,
  ActivateUserUseCase,
  ListInviteesUseCase,
  ListAllInvitesUseCase,
  ListUsersUseCase,
  GetAdminDashboardUseCase,
  InviteTeamMemberUseCase,
  InviteUserUseCase,
  AddUserUseCase,
  DeleteAccountUseCase,
  RestoreUserUseCase,
  UpdateUserUseCase,
];

@Module({
  imports: [InfrastructureModule, UploadModule, SubscriptionModule],
  providers: [...useCases, UserPolicy, OtpUtil, RolesUtil],
  exports: [...useCases, UserPolicy],
})
export class UserModule {}
