import { Injectable, NotFoundException } from "@nestjs/common";
import { EmailTemplateRepository } from "@/infrastructure/database/email-template/email-template.repository";

export type TemplateVariables = Record<string, string | number | boolean>;

export interface RenderedTemplate {
  subject: string;
  html: string;
  text: string | null;
}

const footer = (data: TemplateVariables) => `
  <p style="color:#71717a;font-size:12px;text-align:center;margin:24px 0 0;">
    © ${data.year || new Date().getFullYear()} ${data.appName || "Wokka"}. All rights reserved.
  </p>`;

const shell = (data: TemplateVariables, body: string) => `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
  </head>
  <body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,-apple-system,BlinkMacSystemFont,&quot;Segoe UI&quot;,sans-serif;">
    <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
      <div style="background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:40px;box-shadow:0 8px 30px rgba(10,10,10,0.06);">
        <div style="margin:0 0 32px;color:#0a0a0a;font-size:17px;font-weight:800;letter-spacing:-0.6px;">WOKKA <span style="color:#a1a1aa;font-weight:400;">/ WORK, CONNECTED</span></div>
        ${body}
      </div>
      ${footer(data)}
    </div>
  </body>
  </html>`;

@Injectable()
export class TemplateRendererService {
  constructor(private readonly emailTemplateRepo: EmailTemplateRepository) {}

  async render(
    key: string,
    variables: TemplateVariables,
  ): Promise<RenderedTemplate> {
    const template = await this.emailTemplateRepo.findByKey(key);
    if (!template) {
      throw new NotFoundException(`Email template '${key}' not found`);
    }

    return {
      subject: this.interpolate(template.subject, variables),
      html: shell(
        variables,
        this.interpolate(template.html_content, variables),
      ),
      text: template.text_content
        ? this.interpolate(template.text_content, variables)
        : null,
    };
  }

  private interpolate(template: string, data: TemplateVariables): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
      String(data[key] ?? ""),
    );
  }
}
