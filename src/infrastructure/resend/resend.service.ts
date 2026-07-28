import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";
import { EnvironmentConfig } from "@/config";
import { EmailTemplateName, StructuredLogger } from "@/common";
import {
  emailTemplates,
  TemplateData,
} from "@/common/templates/email.templates";

export interface SendEmailOptions {
  to: string | string[];
  subject?: string;
  template?: EmailTemplateName;
  templateData?: TemplateData;
  html?: string;
}

@Injectable()
export class ResendService {
  private readonly logger = new StructuredLogger(ResendService.name);
  private readonly resend: Resend;
  private readonly fromEmail: string;
  private readonly fromName: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {
    const resendConfig = this.configService.get("resend", { infer: true });
    this.resend = new Resend(resendConfig?.api_key || "");
    this.fromEmail = resendConfig?.from_email || "noreply@worker.com";
    this.fromName = resendConfig?.from_name || "Worker";

    this.logger.info("Resend initialized", {
      from_email: this.fromEmail,
      from_name: this.fromName,
    });
  }

  async sendEmail(
    options: SendEmailOptions,
  ): Promise<{ id: string; success: boolean }> {
    try {
      let html: string;
      let subject: string;

      if (options.template && emailTemplates[options.template]) {
        const rendered = emailTemplates[options.template](
          options.templateData || {},
        );
        html = rendered.html;
        subject = options.subject || rendered.subject;
      } else if (options.html) {
        html = options.html;
        subject = options.subject || "No Subject";
      } else {
        throw new Error("Either template or html must be provided");
      }

      const recipients = Array.isArray(options.to) ? options.to : [options.to];

      const result = await this.resend.emails.send({
        from: `${this.fromName} <${this.fromEmail}>`,
        to: recipients,
        subject,
        html,
      });

      if ((result as any).error) {
        this.logger.error(
          "Resend API error",
          new Error(
            typeof (result as any).error === "string"
              ? (result as any).error
              : (JSON.stringify((result as any).error) ?? "Unknown error"),
          ),
          {
            to: recipients,
            template: options.template,
          },
        );
        return { id: "", success: false };
      }

      this.logger.info("Email sent successfully", {
        id: result.data?.id,
        to: recipients,
        template: options.template,
        subject,
      });

      return { id: result.data?.id || "", success: true };
    } catch (error) {
      this.logger.error(
        "Failed to send email",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
        {
          to: options.to,
          template: options.template,
        },
      );
      return { id: "", success: false };
    }
  }
}
