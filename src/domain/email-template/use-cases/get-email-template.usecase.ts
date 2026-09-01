import { Injectable } from "@nestjs/common";
import { IApiResponse } from "@/common";
import { ResponseBuilder } from "@/common";
import { StructuredLogger } from "@/common";
import { EmailTemplateRepository } from "@/infrastructure/database/email-template/email-template.repository";
import { EmailTemplateData } from "../interface/email-template.interface";

@Injectable()
export class GetEmailTemplateUseCase {
  private readonly logger = new StructuredLogger(GetEmailTemplateUseCase.name);

  constructor(private readonly emailTemplateRepo: EmailTemplateRepository) {}

  async execute(data: {
    id: string;
  }): Promise<IApiResponse<EmailTemplateData>> {
    try {
      const template = await this.emailTemplateRepo.findById(data.id);
      if (!template) {
        return ResponseBuilder.notFound("Email template not found");
      }

      const mapped: EmailTemplateData = {
        id: template.id,
        name: template.name,
        key: template.key,
        category: template.category,
        subject: template.subject,
        html_content: template.html_content,
        text_content: template.text_content,
        variables: template.variables,
        status: template.status,
        created_by: template.created_by,
        created_at: template.created_at,
        updated_at: template.updated_at,
      };

      return ResponseBuilder.success(
        mapped,
        "Email template retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get email template failed", error);
      return ResponseBuilder.internalError("Failed to retrieve email template");
    }
  }
}
