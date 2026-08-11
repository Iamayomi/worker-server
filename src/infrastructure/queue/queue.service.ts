import { StructuredLogger } from "@/common/logging/structured-logger";
import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { UploadedFileData, QueueName, JobName } from "@/common";
import { FileUploadJobData } from "./interface/file-upload.interface";
import { HealthCheckResult } from "@/common/types/health.types";

@Injectable()
export class QueueService {
  private readonly logger = new StructuredLogger(QueueService.name);

  constructor(
    @InjectQueue(QueueName.FILE_UPLOAD) private readonly fileUploadQueue: Queue,
  ) {}

  // =====================================
  // FILE UPLOAD QUEUE
  // =====================================

  async addFileUploadJob(data: {
    file: UploadedFileData;
    folder: string;
    userId: string;
    allowPdf?: boolean;
    allowImage?: boolean;
    maxSizeBytes?: number;
  }): Promise<{ jobId: string }> {
    // BullMQ serialises payloads to JSON, so the buffer must be sent as
    // base64 text and decoded back to a Buffer inside the processor.
    const jobData: FileUploadJobData = {
      file: {
        fieldname: data.file.fieldname,
        originalname: data.file.originalname,
        encoding: data.file.encoding,
        mimetype: data.file.mimetype,
        size: data.file.size,
        buffer: data.file.buffer.toString("base64"),
      },
      folder: data.folder,
      userId: data.userId,
      allowPdf: data.allowPdf,
      allowImage: data.allowImage,
      maxSizeBytes: data.maxSizeBytes,
    };

    const job = await this.fileUploadQueue.add(JobName.UPLOAD_FILE, jobData, {
      priority: 2,
      attempts: 2,
      backoff: { type: "exponential", delay: 3000 },
    });

    this.logger.info("File upload job added", {
      jobId: job.id,
      fileName: data.file.originalname,
      folder: data.folder,
    });

    return { jobId: job.id };
  }

  async checkHealth(): Promise<HealthCheckResult> {
    try {
      const startedAt = Date.now();
      const client = await this.fileUploadQueue.client;
      await client.info();
      const latencyMs = Date.now() - startedAt;
      const counts = await this.fileUploadQueue.getJobCounts(
        "waiting",
        "active",
        "failed",
        "completed",
      );
      return {
        status: "healthy",
        latency_ms: latencyMs,
        details: {
          queue: QueueName.FILE_UPLOAD,
          waiting: counts.waiting,
          active: counts.active,
          failed: counts.failed,
          completed: counts.completed,
        },
      };
    } catch (error) {
      this.logger.error("Queue health check failed", error);
      return {
        status: "unhealthy",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
}
