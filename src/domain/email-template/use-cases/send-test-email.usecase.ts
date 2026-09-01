import { Injectable } from "@nestjs/common";
import { IApiResponse } from "@/common";
import { ResponseBuilder } from "@/common";
import { StructuredLogger } from "@/common";
import { EmailTemplateRepository } from "@/infrastructure/database/email-template/email-template.repository";
import { ResendService } from "@/infrastructure/resend/resend.service";

@Injectable()
export class SendTestEmailUseCase {
  private readonly logger = new StructuredLogger(SendTestEmailUseCase.name);

  constructor(
    private readonly emailTemplateRepo: EmailTemplateRepository,
    private readonly resendService: ResendService,
  ) {}

  async execute(data: {
    id: string;
    to: string;
    variables: Record<string, string>;
  }): Promise<IApiResponse<{ sent: boolean; message: string }>> {
    try {
      const template = await this.emailTemplateRepo.findById(data.id);
      if (!template) {
        return ResponseBuilder.notFound("Email template not found");
      }

      const subject = this.interpolate(template.subject, data.variables);
      const html = this.interpolate(template.html_content, data.variables);

      const result = await this.resendService.sendEmail({
        to: data.to,
        subject,
        html,
      });

      if (!result.success) {
        return ResponseBuilder.internalError("Failed to send test email");
      }

      return ResponseBuilder.success(
        { sent: true, message: `Test email sent to ${data.to}` },
        "Test email sent successfully",
      );
    } catch (error) {
      this.logger.error("Send test email failed", error);
      return ResponseBuilder.internalError("Failed to send test email");
    }
  }

  private interpolate(template: string, data: Record<string, string>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
      String(data[key] ?? ""),
    );
  }
}
