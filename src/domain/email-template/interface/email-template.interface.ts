import { EmailTemplateCategory, EmailTemplateStatus } from "@/common";

export interface EmailTemplateData {
  id: string;
  name: string;
  key: string;
  category: EmailTemplateCategory;
  subject: string;
  html_content: string;
  text_content: string | null;
  variables: string[];
  status: EmailTemplateStatus;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ListEmailTemplatesData {
  templates: EmailTemplateData[];
  total: number;
}

export interface PreviewEmailTemplateData {
  subject: string;
  html: string;
  text: string | null;
}
