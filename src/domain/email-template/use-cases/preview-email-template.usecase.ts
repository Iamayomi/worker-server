import { Injectable } from "@nestjs/common";
import { IApiResponse } from "@/common";
import { ResponseBuilder } from "@/common";
import { StructuredLogger } from "@/common";
import { EmailTemplateRepository } from "@/infrastructure/database/email-template/email-template.repository";
import { PreviewEmailTemplateData } from "../interface/email-template.interface";

@Injectable()
export class PreviewEmailTemplateUseCase {
  private readonly logger = new StructuredLogger(
    PreviewEmailTemplateUseCase.name,
  );

  constructor(private readonly emailTemplateRepo: EmailTemplateRepository) {}

  async execute(data: {
    id: string;
    variables: Record<string, string>;
  }): Promise<IApiResponse<PreviewEmailTemplateData>> {
    try {
      const template = await this.emailTemplateRepo.findById(data.id);
      if (!template) {
        return ResponseBuilder.notFound("Email template not found");
      }

      const subject = this.interpolate(template.subject, data.variables);
      const html = this.interpolate(template.html_content, data.variables);
      const text = template.text_content
        ? this.interpolate(template.text_content, data.variables)
        : null;

      return ResponseBuilder.success(
        { subject, html, text },
        "Email template preview generated",
      );
    } catch (error) {
      this.logger.error("Preview email template failed", error);
      return ResponseBuilder.internalError("Failed to preview email template");
    }
  }

  private interpolate(template: string, data: Record<string, string>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
      String(data[key] ?? ""),
    );
  }
}
