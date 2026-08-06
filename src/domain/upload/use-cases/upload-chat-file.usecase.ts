import { Injectable } from "@nestjs/common";
import { StructuredLogger, UploadedFileData } from "@/common";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CloudinaryService } from "@/infrastructure/cloudinary/cloudinary.service";

export interface UploadChatFileResult {
  url: string;
  publicId: string;
  name: string;
  size: number;
  type: string;
}

@Injectable()
export class UploadChatFileUseCase {
  private readonly logger = new StructuredLogger(UploadChatFileUseCase.name);

  private readonly MAX_SIZE = 20 * 1024 * 1024; // 20MB

  constructor(private readonly cloudinaryService: CloudinaryService) {}

  private readonly IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
  ];

  private readonly ALLOWED_TYPES = [
    ...this.IMAGE_TYPES,
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "text/csv",
    "application/zip",
    "application/x-zip-compressed",
    "application/rtf",
  ];

  async execute(data: {
    userId: string;
    file: UploadedFileData;
  }): Promise<IApiResponse<UploadChatFileResult>> {
    const { userId, file } = data;

    if (!this.ALLOWED_TYPES.includes(file.mimetype)) {
      return ResponseBuilder.error(
        createBadRequestError(
          "Invalid file type. Allowed: images, PDF, Word, Excel, PowerPoint, CSV, TXT, RTF, ZIP",
        ),
      );
    }

    if (file.size > this.MAX_SIZE) {
      return ResponseBuilder.error(
        createBadRequestError("File size exceeds 20MB limit"),
      );
    }

    try {
      const result =
        file.mimetype.startsWith("image/") &&
        this.IMAGE_TYPES.includes(file.mimetype)
          ? await this.cloudinaryService.uploadImage(file, "chat")
          : await this.cloudinaryService.uploadFile(file, "chat");

      const uploadResult: UploadChatFileResult = {
        url: result.secure_url,
        publicId: result.public_id,
        name: file.originalname,
        size: file.size,
        type: file.mimetype,
      };

      this.logger.info("Chat file uploaded", {
        userId,
        publicId: result.public_id,
      });

      return ResponseBuilder.success(uploadResult, "File uploaded");
    } catch (error) {
      this.logger.error("Chat file upload failed", error);
      return ResponseBuilder.internalError("Failed to upload file");
    }
  }
}
