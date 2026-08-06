import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Inject } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import { CloudinaryService } from "../cloudinary/cloudinary.service";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import {
  UploadedFileData,
  QueueName,
  IVirusScanner,
  VIRUS_SCANNER,
} from "@/common";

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
    private readonly userRepo: UserRepository,
  ) {
    super();
  }

  async process(job: Job<FileUploadJobData>): Promise<FileUploadResult> {
    this.logger.info(`Processing file upload job ${job.id}`, {
      fileName: job.data.file.originalname,
      folder: job.data.folder,
    });

    // BullMQ serialises job payloads to JSON, so the file buffer arrives
    // base64-encoded. Rebuild a real Buffer before scanning/uploading.
    const file: UploadedFileData = {
      fieldname: job.data.file.fieldname,
      originalname: job.data.file.originalname,
      encoding: job.data.file.encoding,
      mimetype: job.data.file.mimetype,
      size: job.data.file.size,
      buffer: Buffer.from(job.data.file.buffer, "base64"),
    };

    try {
      await job.updateProgress(10);

      // 1. Validate file
      const validation = this.validateFile({
        file,
        allowPdf: job.data.allowPdf,
        allowImage: job.data.allowImage,
        maxSizeBytes: job.data.maxSizeBytes,
      });
      if (!validation.valid) {
        this.logger.warn(`File validation failed: ${validation.error}`);
        return { success: false, error: validation.error };
      }

      await job.updateProgress(30);

      // 2. Scan for viruses using IVirusScanner
      const scanResult = await this.virusScanner.scanFile(file);
      if (!scanResult.clean) {
        const reason = scanResult.virus || scanResult.error || "Virus detected";
        this.logger.warn(`Virus scan failed: ${reason}`);
        return { success: false, error: reason };
      }

      await job.updateProgress(60);

      // 3. Upload to Cloudinary
      const isImage = ALLOWED_IMAGE_TYPES.includes(file.mimetype);
      const uploadResult = isImage
        ? await this.cloudinaryService.uploadImage(file, job.data.folder)
        : await this.cloudinaryService.uploadFile(file, job.data.folder);

      await job.updateProgress(90);

      // Persist the avatar URL on the user once the image is on Cloudinary
      if (job.data.folder === "avatars" && uploadResult.secure_url) {
        try {
          await this.userRepo.updateDomain(job.data.userId, {
            avatar_url: uploadResult.secure_url,
          });
          this.logger.info("Avatar URL saved for user", {
            userId: job.data.userId,
            url: uploadResult.secure_url,
          });
        } catch (error) {
          this.logger.error(
            "Failed to save avatar URL for user",
            error instanceof Error ? error : new Error(String(error)),
            { userId: job.data.userId },
          );
        }
      }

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

  private validateFile(data: {
    file: UploadedFileData;
    allowPdf?: boolean;
    allowImage?: boolean;
    maxSizeBytes?: number;
  }): {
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
