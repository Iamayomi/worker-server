import { UploadedFileData } from "@/common";

export interface UploadAvatarInput {
  userId: string;
  file: UploadedFileData;
}

export interface UploadDocumentInput {
  userId: string;
  file: UploadedFileData;
  folder?: string;
}

export interface UploadResult {
  success: boolean;
  url?: string;
  publicId?: string;
  format?: string;
  size?: number;
  error?: string;
}

export type UploadFolder = "avatars" | "documents";
