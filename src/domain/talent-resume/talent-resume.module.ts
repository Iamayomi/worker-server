import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { UploadResumeUseCase } from "./use-cases/upload-resume.usecase";
import { ListResumesUseCase } from "./use-cases/list-resumes.usecase";
import { DeleteResumeUseCase } from "./use-cases/delete-resume.usecase";
import { SetPrimaryResumeUseCase } from "./use-cases/set-primary-resume.usecase";
import { AdminListAllResumesUseCase } from "./use-cases/admin-list-all-resumes.usecase";
import { AdminDeleteResumeUseCase } from "./use-cases/admin-delete-resume.usecase";
import { AdminUploadResumeUseCase } from "./use-cases/admin-upload-resume.usecase";

const useCases = [
  UploadResumeUseCase,
  ListResumesUseCase,
  DeleteResumeUseCase,
  SetPrimaryResumeUseCase,
  AdminListAllResumesUseCase,
  AdminDeleteResumeUseCase,
  AdminUploadResumeUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class TalentResumeModule {}
