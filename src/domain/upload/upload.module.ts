import { Module } from "@nestjs/common";
import { UploadAvatarUseCase } from "./use-cases/upload-avatar.usecase";
import { UploadDocumentUseCase } from "./use-cases/upload-document.usecase";
import { UserModule } from "../user/user.module";
import { QueueModule } from "@/infrastructure/queue/queue.module";

@Module({
  imports: [UserModule, QueueModule],
  providers: [UploadAvatarUseCase, UploadDocumentUseCase],
  exports: [UploadAvatarUseCase, UploadDocumentUseCase],
})
export class UploadModule {}
