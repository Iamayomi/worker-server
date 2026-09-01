import { Injectable } from "@nestjs/common";
import { IApiResponse } from "@/common";
import { ResponseBuilder } from "@/common";
import { StructuredLogger } from "@/common";
import { EmailTemplateRepository } from "@/infrastructure/database/email-template/email-template.repository";
import { EmailTemplateCategory, EmailTemplateStatus } from "@/common";
import { EmailTemplateData } from "../interface/email-template.interface";

@Injectable()
export class CreateEmailTemplateUseCase {
  private readonly logger = new StructuredLogger(
    CreateEmailTemplateUseCase.name,
  );

  constructor(private readonly emailTemplateRepo: EmailTemplateRepository) {}

  async execute(data: {
    name: string;
    key: string;
    category: EmailTemplateCategory;
    subject: string;
    html_content: string;
    text_content?: string;
    status?: EmailTemplateStatus;
    created_by?: string;
  }): Promise<IApiResponse<EmailTemplateData>> {
    try {
      const exists = await this.emailTemplateRepo.existsByKey(data.key);
      if (exists) {
        return ResponseBuilder.conflict(
          `A template with key '${data.key}' already exists`,
        );
      }

      const variables = this.extractVariables(
        data.subject +
          " " +
          data.html_content +
          " " +
          (data.text_content || ""),
      );

      const template = await this.emailTemplateRepo.create({
        name: data.name,
        key: data.key,
        category: data.category,
        subject: data.subject,
        html_content: data.html_content,
        text_content: data.text_content || null,
        variables,
        status: data.status || EmailTemplateStatus.DRAFT,
        created_by: data.created_by || null,
      });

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
        "Email template created successfully",
      );
    } catch (error) {
      this.logger.error("Create email template failed", error);
      return ResponseBuilder.internalError("Failed to create email template");
    }
  }

  private extractVariables(content: string): string[] {
    const regex = /\{\{(\w+)\}\}/g;
    const variables = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = regex.exec(content)) !== null) {
      variables.add(match[1]);
    }
    return Array.from(variables).sort();
  }
}
