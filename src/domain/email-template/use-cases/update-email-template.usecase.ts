import { Injectable } from "@nestjs/common";
import { IApiResponse } from "@/common";
import { ResponseBuilder } from "@/common";
import { StructuredLogger } from "@/common";
import { EmailTemplateRepository } from "@/infrastructure/database/email-template/email-template.repository";
import { EmailTemplateCategory, EmailTemplateStatus } from "@/common";
import { EmailTemplateData } from "../interface/email-template.interface";

@Injectable()
export class UpdateEmailTemplateUseCase {
  private readonly logger = new StructuredLogger(
    UpdateEmailTemplateUseCase.name,
  );

  constructor(private readonly emailTemplateRepo: EmailTemplateRepository) {}

  async execute(data: {
    id: string;
    name?: string;
    category?: EmailTemplateCategory;
    subject?: string;
    html_content?: string;
    text_content?: string;
    status?: EmailTemplateStatus;
  }): Promise<IApiResponse<EmailTemplateData>> {
    try {
      const existing = await this.emailTemplateRepo.findById(data.id);
      if (!existing) {
        return ResponseBuilder.notFound("Email template not found");
      }

      const updates: Record<string, any> = {};

      if (data.name !== undefined) updates.name = data.name;
      if (data.category !== undefined) updates.category = data.category;
      if (data.subject !== undefined) updates.subject = data.subject;
      if (data.html_content !== undefined)
        updates.html_content = data.html_content;
      if (data.text_content !== undefined)
        updates.text_content = data.text_content;
      if (data.status !== undefined) updates.status = data.status;

      if (
        data.subject !== undefined ||
        data.html_content !== undefined ||
        data.text_content !== undefined
      ) {
        const subject = data.subject ?? existing.subject;
        const html = data.html_content ?? existing.html_content;
        const text =
          data.text_content !== undefined
            ? data.text_content
            : existing.text_content;
        updates.variables = this.extractVariables(
          subject + " " + html + " " + (text || ""),
        );
      }

      const updated = await this.emailTemplateRepo.update(data.id, updates);

      const mapped: EmailTemplateData = {
        id: updated.id,
        name: updated.name,
        key: updated.key,
        category: updated.category,
        subject: updated.subject,
        html_content: updated.html_content,
        text_content: updated.text_content,
        variables: updated.variables,
        status: updated.status,
        created_by: updated.created_by,
        created_at: updated.created_at,
        updated_at: updated.updated_at,
      };

      return ResponseBuilder.success(
        mapped,
        "Email template updated successfully",
      );
    } catch (error) {
      this.logger.error("Update email template failed", error);
      return ResponseBuilder.internalError("Failed to update email template");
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
