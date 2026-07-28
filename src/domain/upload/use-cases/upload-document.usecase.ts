import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { QueueService } from "@/infrastructure/queue/queue.service";
import { UploadDocumentDto } from "@/presentation/upload/dto/upload.dto";

@Injectable()
export class UploadDocumentUseCase {
  private readonly logger = new StructuredLogger(UploadDocumentUseCase.name);

  private readonly ALLOWED_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png",
  ];
  private readonly MAX_SIZE = 10 * 1024 * 1024; // 10MB

  constructor(private readonly queueService: QueueService) {}

  async execute(data: UploadDocumentDto) {
    const { userId, file, folder = "documents" } = data;

    this.logger.info("Processing document upload", {
      userId,
      fileName: file.originalname,
      fileSize: file.size,
    });

    // 1. Business validation
    if (!this.ALLOWED_TYPES.includes(file.mimetype)) {
      return ResponseBuilder.error(
        createInternalError("Invalid file type. Allowed: PDF, JPEG, PNG"),
      );
    }

    if (file.size > this.MAX_SIZE) {
      return ResponseBuilder.error(
        createInternalError("File size exceeds 10MB limit"),
      );
    }

    // 2. Queue upload (fire-and-forget)
    const { jobId } = await this.queueService.addFileUploadJob({
      file,
      folder,
      userId,
      allowImage: true,
      allowPdf: true,
      maxSizeBytes: this.MAX_SIZE,
    });

    this.logger.info("Document upload queued", { userId, jobId });

    return ResponseBuilder.success(
      { jobId, message: "Upload in progress" },
      "Document upload queued",
      202,
    );
  }
}
