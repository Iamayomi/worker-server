import { TemplateVariables } from "../template-renderer.service";

export interface SendEmailOptions {
  to: string | string[];
  subject?: string;
  template?: string;
  templateData?: TemplateVariables;
  html?: string;
  headers?: Record<string, string>;
}

export interface SendEmailResponse {
  id: string;
  success: boolean;
}
