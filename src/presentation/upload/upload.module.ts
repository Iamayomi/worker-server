import { Module } from "@nestjs/common";
import { UploadController } from "./upload.controller";
import { UploadModule as DomainUploadModule } from "@/domain/upload/upload.module";

@Module({
  imports: [DomainUploadModule],
  controllers: [UploadController],
})
export class UploadPresentationModule {}
