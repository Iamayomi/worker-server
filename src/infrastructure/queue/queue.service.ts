import { StructuredLogger } from "@/common/logging/structured-logger";
import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { UploadedFileData, QueueName, JobName } from "@/common";
import { FileUploadJobData } from "./file-upload.processor";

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
    const jobData: FileUploadJobData = {
      file: data.file,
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
}
