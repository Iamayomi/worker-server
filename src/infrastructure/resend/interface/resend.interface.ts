import { EmailTemplateName } from "@/common";
import { TemplateData } from "@/common/templates/email.templates";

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
