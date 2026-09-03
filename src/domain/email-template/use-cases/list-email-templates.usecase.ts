import { Injectable } from "@nestjs/common";
import { IApiResponse } from "@/common";
import { ResponseBuilder } from "@/common";
import { StructuredLogger } from "@/common";
import { EmailTemplateRepository } from "@/infrastructure/database/email-template/email-template.repository";
import { EmailTemplateCategory, EmailTemplateStatus } from "@/common";
import {
  EmailTemplateData,
  ListEmailTemplatesData,
} from "../interface/email-template.interface";

@Injectable()
export class ListEmailTemplatesUseCase {
  private readonly logger = new StructuredLogger(
    ListEmailTemplatesUseCase.name,
  );

  constructor(private readonly emailTemplateRepo: EmailTemplateRepository) {}

  async execute(data: {
    category?: EmailTemplateCategory;
    status?: EmailTemplateStatus;
    search?: string;
  }): Promise<IApiResponse<ListEmailTemplatesData>> {
    try {
      const templates = await this.emailTemplateRepo.findFiltered({
        category: data.category,
        status: data.status,
        search: data.search,
      });

      const mapped: EmailTemplateData[] = templates.map(t => ({
        id: t.id,
        name: t.name,
        key: t.key,
        category: t.category,
        subject: t.subject,
        html_content: t.html_content,
        text_content: t.text_content,
        variables: t.variables,
        status: t.status,
        created_by: t.created_by,
        created_at: t.created_at,
        updated_at: t.updated_at,
      }));

      return ResponseBuilder.success(
        { templates: mapped, total: mapped.length },
        "Email templates retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List email templates failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve email templates",
      );
    }
  }
}
