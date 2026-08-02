import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Inject } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import { CloudinaryService } from "../cloudinary/cloudinary.service";
import {
  UploadedFileData,
  QueueName,
  IVirusScanner,
  VIRUS_SCANNER,
} from "@/common";

export interface FileUploadJobData {
  file: UploadedFileData;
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

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

const ALLOWED_PDF_TYPES = ["application/pdf"];

const DEFAULT_MAX_SIZE = 10 * 1024 * 1024; // 10MB

@Processor(QueueName.FILE_UPLOAD)
export class FileUploadProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger(FileUploadProcessor.name);

  constructor(
    @Inject(CloudinaryService)
    private readonly cloudinaryService: CloudinaryService,
    @Inject(VIRUS_SCANNER) private readonly virusScanner: IVirusScanner,
  ) {
    super();
  }

  async process(job: Job<FileUploadJobData>): Promise<FileUploadResult> {
    this.logger.info(`Processing file upload job ${job.id}`, {
      fileName: job.data.file.originalname,
      folder: job.data.folder,
    });

    try {
      await job.updateProgress(10);

      // 1. Validate file
      const validation = this.validateFile(job.data);
      if (!validation.valid) {
        this.logger.warn(`File validation failed: ${validation.error}`);
        return { success: false, error: validation.error };
      }

      await job.updateProgress(30);

      // 2. Scan for viruses using IVirusScanner
      const scanResult = await this.virusScanner.scanFile(job.data.file);
      if (!scanResult.clean) {
        const reason = scanResult.virus || scanResult.error || "Virus detected";
        this.logger.warn(`Virus scan failed: ${reason}`);
        return { success: false, error: reason };
      }

      await job.updateProgress(60);

      // 3. Upload to Cloudinary
      const isImage = ALLOWED_IMAGE_TYPES.includes(job.data.file.mimetype);
      const uploadResult = isImage
        ? await this.cloudinaryService.uploadImage(
            job.data.file,
            job.data.folder,
          )
        : await this.cloudinaryService.uploadFile(
            job.data.file,
            job.data.folder,
          );

      await job.updateProgress(90);

      await job.updateProgress(100);

      this.logger.info(`File upload job ${job.id} completed`);

      return {
        success: true,
        url: uploadResult.secure_url,
        publicId: uploadResult.public_id,
        format: uploadResult.format,
        resourceType: uploadResult.resource_type,
        size: uploadResult.bytes,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Upload failed";
      this.logger.error(
        `File upload job ${job.id} failed`,
        error instanceof Error ? error : new Error(errorMessage),
      );

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  private validateFile(data: FileUploadJobData): {
    valid: boolean;
    error?: string;
  } {
    const {
      file,
      allowPdf = true,
      allowImage = true,
      maxSizeBytes = DEFAULT_MAX_SIZE,
    } = data;

    if (file.size > maxSizeBytes) {
      return {
        valid: false,
        error: `File exceeds ${Math.round(maxSizeBytes / 1024 / 1024)}MB limit`,
      };
    }

    if (file.size === 0) {
      return { valid: false, error: "File is empty" };
    }

    const isImage = ALLOWED_IMAGE_TYPES.includes(file.mimetype);
    const isPdf = ALLOWED_PDF_TYPES.includes(file.mimetype);

    if (!isImage && !isPdf) {
      return { valid: false, error: `File type ${file.mimetype} not allowed` };
    }

    if (isImage && !allowImage) {
      return { valid: false, error: "Image files not allowed" };
    }

    if (isPdf && !allowPdf) {
      return { valid: false, error: "PDF files not allowed" };
    }

    return { valid: true };
  }
}
