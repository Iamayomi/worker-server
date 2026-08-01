import { Injectable, BadRequestException } from "@nestjs/common";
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

export interface SendEmailResponse {
  id: string;
  success: boolean;
}

@Injectable()
export class ResendService {
  private readonly logger = new StructuredLogger(ResendService.name);
  private readonly resend: Resend;
  private readonly fromAddress: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {
    const resendConfig = this.configService.get("resend", { infer: true });

    this.resend = new Resend(resendConfig?.api_key || "");

    const fromEmail = resendConfig?.from_email || "noreply@worker.com";
    const fromName = resendConfig?.from_name || "Worker Server";
    this.fromAddress = `${fromName} <${fromEmail}>`;

    this.logger.info("Resend service initialized successfully", {
      fromAddress: this.fromAddress,
    });
  }

  async sendEmail(options: SendEmailOptions): Promise<SendEmailResponse> {
    const recipients = Array.isArray(options.to) ? options.to : [options.to];

    try {
      // 1. Core structural guard validation
      if (!options.template && !options.html) {
        throw new BadRequestException(
          "Either an email template layout or direct html content markup must be provided",
        );
      }

      // 2. Resolve HTML markup content and subject text details
      let html = options.html || "";
      let subject = options.subject || "No Subject";

      if (options.template) {
        const renderTemplate = emailTemplates[options.template];
        if (!renderTemplate) {
          throw new BadRequestException(
            `Requested template format structure '${options.template}' does not exist`,
          );
        }

        const rendered = renderTemplate(options.templateData || {});
        html = rendered.html;
        subject = options.subject || rendered.subject;
      }

      // 3. Dispatch data directly payload out to Resend SDK integration
      const { data, error } = await this.resend.emails.send({
        from: this.fromAddress,
        to: recipients,
        subject,
        html,
      });

      // 4. Handle SDK managed API errors explicitly
      if (error) {
        this.logger.error(
          "Resend engine API error received from delivery server processing logs",
          this.normalizeError(error),
          { to: recipients, template: options.template },
        );
        return { id: "", success: false };
      }

      this.logger.info("Email delivery request processed successfully", {
        id: data?.id,
        to: recipients,
        template: options.template,
        subject,
      });

      return { id: data?.id || "", success: true };
    } catch (error) {
      this.logger.error(
        "Critical error failed to compile or submit email dispatch workflow execution",
        this.normalizeError(error),
        { to: recipients, template: options.template },
      );
      return { id: "", success: false };
    }
  }

  /**
   * Helper utility to normalize dynamic engine execution blocks directly into valid Error class types
   */
  private normalizeError(error: unknown): Error {
    if (error instanceof Error) return error;
    if (typeof error === "string") return new Error(error);

    try {
      return new Error(
        JSON.stringify(error) ??
          "An unmapped unknown internal execution error tracking string occurred",
      );
    } catch {
      return new Error(
        "Fatal execution error occurred that cannot safely serialize to readable string formatting schemas",
      );
    }
  }
}
