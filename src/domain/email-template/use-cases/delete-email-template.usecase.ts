import { Injectable } from "@nestjs/common";
import { IApiResponse } from "@/common";
import { ResponseBuilder } from "@/common";
import { StructuredLogger } from "@/common";
import { EmailTemplateRepository } from "@/infrastructure/database/email-template/email-template.repository";

@Injectable()
export class DeleteEmailTemplateUseCase {
  private readonly logger = new StructuredLogger(
    DeleteEmailTemplateUseCase.name,
  );

  constructor(private readonly emailTemplateRepo: EmailTemplateRepository) {}

  async execute(data: {
    id: string;
  }): Promise<IApiResponse<{ deleted: boolean }>> {
    try {
      const existing = await this.emailTemplateRepo.findById(data.id);
      if (!existing) {
        return ResponseBuilder.notFound("Email template not found");
      }

      await this.emailTemplateRepo.softDeleteById(data.id);

      return ResponseBuilder.success(
        { deleted: true },
        "Email template deleted successfully",
      );
    } catch (error) {
      this.logger.error("Delete email template failed", error);
      return ResponseBuilder.internalError("Failed to delete email template");
    }
  }
}
