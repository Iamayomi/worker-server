import { Module } from "@nestjs/common";
import { InfrastructureModule } from "../infrastructure/infrastructure.module";
import { DomainModule } from "@/domain/domain.module";
import { AuthController } from "./auth/auth.controller";
import { UserController } from "./user/user.controller";
import { AdminController } from "./admin/admin.controller";
import { SessionController } from "./session/session.controller";
import { ChatGateway } from "./gateways/chat.gateway";
import { UploadController } from "./upload/upload.controller";
import { UploadModule as DomainUploadModule } from "@/domain/upload/upload.module";

@Module({
  imports: [InfrastructureModule, DomainModule, DomainUploadModule],
  controllers: [
    AuthController,
    UserController,
    AdminController,
    SessionController,
    UploadController,
  ],
  providers: [ChatGateway],
  exports: [ChatGateway],
})
export class PresentationModule {}
