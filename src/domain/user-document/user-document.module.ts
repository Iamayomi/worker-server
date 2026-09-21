import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { CloudinaryModule } from "@/infrastructure/cloudinary/cloudinary.module";
import { GetMyVerificationUseCase } from "./use-cases/get-my-verification.usecase";
import { SubmitVerificationUseCase } from "./use-cases/submit-verification.usecase";
import { ReviewVerificationUseCase } from "./use-cases/review-verification.usecase";
import { ListAdminVerificationsUseCase } from "./use-cases/list-admin-verifications.usecase";
import { UploadVerificationDocumentUseCase } from "./use-cases/upload-verification-document.usecase";

const useCases = [
  GetMyVerificationUseCase,
  SubmitVerificationUseCase,
  ReviewVerificationUseCase,
  ListAdminVerificationsUseCase,
  UploadVerificationDocumentUseCase,
];

@Module({
  imports: [InfrastructureModule, CloudinaryModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class UserDocumentModule {}
