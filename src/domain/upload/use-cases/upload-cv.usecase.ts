import { Injectable } from "@nestjs/common";
import { StructuredLogger, UploadedFileData } from "@/common";
import {
  ResponseBuilder,
  createBadRequestError,
} from "@/common/responses";
import { CloudinaryService } from "@/infrastructure/cloudinary/cloudinary.service";

@Injectable()
export class UploadCvUseCase {
  private readonly logger = new StructuredLogger(UploadCvUseCase.name);

  private readonly MAX_SIZE = 10 * 1024 * 1024; // 10MB

  constructor(private readonly cloudinaryService: CloudinaryService) {}

  async execute(data: { file: UploadedFileData; userId?: string }) {
    const { file } = data;

    if (file.mimetype !== "application/pdf") {
      return ResponseBuilder.error(
        createBadRequestError("Invalid file type. Only PDF files are allowed"),
      );
    }

    if (file.size > this.MAX_SIZE) {
      return ResponseBuilder.error(
        createBadRequestError("File size exceeds 10MB limit"),
      );
    }

    try {
      const result = await this.cloudinaryService.uploadFile(file, "cv");

      this.logger.info("CV uploaded", {
        userId: data.userId,
        publicId: result.public_id,
      });

      return ResponseBuilder.success(
        {
          url: result.secure_url,
          publicId: result.public_id,
        },
        "CV uploaded successfully",
      );
    } catch (error) {
      this.logger.error("CV upload failed", error);
      return ResponseBuilder.internalError("Failed to upload CV");
    }
  }
}
