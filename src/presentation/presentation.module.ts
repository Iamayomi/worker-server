import { Module } from "@nestjs/common";
import { InfrastructureModule } from "../infrastructure/infrastructure.module";
import { DomainModule } from "@/domain/domain.module";
import { HealthController } from "./health/health.controller";
import { AuthController } from "./auth/auth.controller";
import { UserController } from "./user/user.controller";
import { AdminController } from "./admin/admin.controller";
import { SessionController } from "./session/session.controller";
import { ChatGateway } from "./gateways/chat.gateway";
import { UploadController } from "./upload/upload.controller";
import { TalentProfileController } from "./talent/controllers/talent-profile.controller";
import { TalentExperienceController } from "./talent/controllers/talent-experience.controller";
import { TalentEduController } from "./talent/controllers/talent-edu.controller";
import { TalentCertController } from "./talent/controllers/talent-cert.controller";
import { TalentResumeController } from "./talent/controllers/talent-resume.controller";
import { ClientController } from "./client/client.controller";
import { PartnerController } from "./partner/partner.controller";
import { JobsController } from "./jobs/jobs.controller";
import { ApplicationsController } from "./applications/applications.controller";
import { NotificationsController } from "./notifications/notifications.controller";
import { CommunityController } from "./community/controllers/community.controller";
import { PostController } from "./community/controllers/post.controller";
import { CommentController } from "./community/controllers/comment.controller";
import { EventController } from "./community/controllers/event.controller";
import { FeedController } from "./community/controllers/feed.controller";

@Module({
  imports: [InfrastructureModule, DomainModule],
  controllers: [
    HealthController,
    AuthController,
    UserController,
    AdminController,
    SessionController,
    UploadController,
    TalentProfileController,
    TalentExperienceController,
    TalentEduController,
    TalentCertController,
    TalentResumeController,
    ClientController,
    PartnerController,
    JobsController,
    ApplicationsController,
    NotificationsController,
    CommunityController,
    PostController,
    CommentController,
    EventController,
    FeedController,
  ],
  providers: [ChatGateway],
  exports: [ChatGateway],
})
export class PresentationModule {}
