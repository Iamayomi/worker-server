export interface FileUploadJobData {
  file: {
    fieldname: string;
    originalname: string;
    encoding: string;
    mimetype: string;
    size: number;
    buffer: string;
  };
  folder: string;
  userId: string;
  allowPdf?: boolean;
  allowImage?: boolean;
  maxSizeBytes?: number;
}

export interface FileUploadResult {
  success: boolean;
  url?: string;
  publicId?: string;
  format?: string;
  resourceType?: string;
  size?: number;
  error?: string;
}
