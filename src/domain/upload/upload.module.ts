import { Module } from "@nestjs/common";
import { UploadAvatarUseCase } from "./use-cases/upload-avatar.usecase";
import { UploadDocumentUseCase } from "./use-cases/upload-document.usecase";
import { UploadCvUseCase } from "./use-cases/upload-cv.usecase";
import { UploadChatFileUseCase } from "./use-cases/upload-chat-file.usecase";
import { QueueModule } from "@/infrastructure/queue/queue.module";
import { CloudinaryModule } from "@/infrastructure/cloudinary/cloudinary.module";

@Module({
  imports: [QueueModule, CloudinaryModule],
  providers: [
    UploadAvatarUseCase,
    UploadDocumentUseCase,
    UploadCvUseCase,
    UploadChatFileUseCase,
  ],
  exports: [
    UploadAvatarUseCase,
    UploadDocumentUseCase,
    UploadCvUseCase,
    UploadChatFileUseCase,
  ],
})
export class UploadModule {}
