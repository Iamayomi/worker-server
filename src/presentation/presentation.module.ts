import { Module } from "@nestjs/common";
import { InfrastructureModule } from "../infrastructure/infrastructure.module";
import { DomainModule } from "@/domain/domain.module";
import { HealthController } from "./health/health.controller";
import { AuthController } from "./auth/auth.controller";
import { UserController } from "./user/user.controller";
import { SessionController } from "./session/session.controller";
import { UploadController } from "./upload/upload.controller";
import { NotificationsController } from "./notifications/notifications.controller";
import { ReferralController } from "./referral/referral.controller";
import { ClientProfileController } from "./client-profile/client-profile.controller";

@Module({
  imports: [InfrastructureModule, DomainModule],
  controllers: [
    HealthController,
    AuthController,
    UserController,
    SessionController,
    UploadController,
    NotificationsController,
    ReferralController,
    ClientProfileController,
  ],
})
export class PresentationModule {}
