import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { ListEmailTemplatesUseCase } from "./use-cases/list-email-templates.usecase";
import { GetEmailTemplateUseCase } from "./use-cases/get-email-template.usecase";
import { CreateEmailTemplateUseCase } from "./use-cases/create-email-template.usecase";
import { UpdateEmailTemplateUseCase } from "./use-cases/update-email-template.usecase";
import { DeleteEmailTemplateUseCase } from "./use-cases/delete-email-template.usecase";
import { PreviewEmailTemplateUseCase } from "./use-cases/preview-email-template.usecase";
import { SendTestEmailUseCase } from "./use-cases/send-test-email.usecase";

const useCases = [
  ListEmailTemplatesUseCase,
  GetEmailTemplateUseCase,
  CreateEmailTemplateUseCase,
  UpdateEmailTemplateUseCase,
  DeleteEmailTemplateUseCase,
  PreviewEmailTemplateUseCase,
  SendTestEmailUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class EmailTemplateModule {}
