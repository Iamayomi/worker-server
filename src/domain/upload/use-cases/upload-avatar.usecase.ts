import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { QueueService } from "@/infrastructure/queue/queue.service";
import { IApiResponse } from "@/common/interface/response.interface";
import { UploadAvatarDto } from "@/presentation/upload/dto/upload.dto";
import { UploadAvatarData } from "@/domain/user/interface/user.interface";

@Injectable()
export class UploadAvatarUseCase {
  private readonly logger = new StructuredLogger(UploadAvatarUseCase.name);

  private readonly ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
  ];
  private readonly MAX_SIZE = 5 * 1024 * 1024; // 5MB

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    private readonly queueService: QueueService,
  ) {}

  async execute(data: UploadAvatarDto): Promise<IApiResponse<UploadAvatarData>> {
    const { userId, file } = data;

    this.logger.info("Processing avatar upload", {
      userId,
      fileName: file.originalname,
      fileSize: file.size,
    });

    // 1. Business validation
    if (!this.ALLOWED_TYPES.includes(file.mimetype)) {
      return ResponseBuilder.error(
        createInternalError("Invalid file type. Allowed: JPEG, PNG, GIF, WEBP"),
      );
    }

    if (file.size > this.MAX_SIZE) {
      return ResponseBuilder.error(
        createInternalError("File size exceeds 5MB limit"),
      );
    }

    const user = await this.userRepo.findByIdDomain(userId);
    if (!user) {
      return ResponseBuilder.error(createNotFoundError("User", "id", userId));
    }

    // 2. Queue upload (fire-and-forget)
    const { jobId } = await this.queueService.addFileUploadJob({
      file,
      folder: "avatars",
      userId,
      allowImage: true,
      allowPdf: false,
      maxSizeBytes: this.MAX_SIZE,
    });

    this.logger.info("Avatar upload queued", { userId, jobId });

    return ResponseBuilder.success(
      { jobId, message: "Upload in progress" },
      "Avatar upload queued",
      202,
    );
  }
}
