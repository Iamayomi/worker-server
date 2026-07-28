import { UploadedFileData } from "@/common";

export interface UploadResult {
  success: boolean;
  url?: string;
  publicId?: string;
  format?: string;
  size?: number;
  error?: string;
}

export type UploadFolder = "avatars" | "documents";
