import { Injectable, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";
import { EnvironmentConfig } from "@/config";
import { StructuredLogger } from "@/common";
import { TemplateRendererService } from "./template-renderer.service";
import {
  SendEmailOptions,
  SendEmailResponse,
} from "./interface/resend.interface";

export {
  SendEmailOptions,
  SendEmailResponse,
} from "./interface/resend.interface";

@Injectable()
export class ResendService {
  private readonly logger = new StructuredLogger(ResendService.name);
  private readonly resend: Resend;
  private readonly fromAddress: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
    private readonly templateRenderer: TemplateRendererService,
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
      if (!options.template && !options.html) {
        throw new BadRequestException(
          "Either an email template key or direct html content must be provided",
        );
      }

      let html = options.html || "";
      let subject = options.subject || "No Subject";

      if (options.template) {
        const rendered = await this.templateRenderer.render(
          options.template,
          options.templateData || {},
        );
        html = rendered.html;
        subject = options.subject || rendered.subject;
      }

      const { data, error } = await this.resend.emails.send({
        from: this.fromAddress,
        to: recipients,
        subject,
        html,
        ...(options.headers ? { headers: options.headers } : {}),
      });

      if (error) {
        this.logger.error("Resend API error", this.normalizeError(error), {
          to: recipients,
          template: options.template,
        });
        return { id: "", success: false };
      }

      this.logger.info("Email sent successfully", {
        id: data?.id,
        to: recipients,
        template: options.template,
        subject,
      });

      return { id: data?.id || "", success: true };
    } catch (error) {
      this.logger.error("Failed to send email", this.normalizeError(error), {
        to: recipients,
        template: options.template,
      });
      return { id: "", success: false };
    }
  }

  private normalizeError(error: unknown): Error {
    if (error instanceof Error) return error;
    if (typeof error === "string") return new Error(error);

    try {
      return new Error(JSON.stringify(error) ?? "Unknown error");
    } catch {
      return new Error("Unknown error");
    }
  }
}
