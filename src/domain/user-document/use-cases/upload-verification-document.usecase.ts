import { Injectable } from "@nestjs/common";
import { StructuredLogger, UploadedFileData } from "@/common";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { CloudinaryService } from "@/infrastructure/cloudinary/cloudinary.service";
import { IApiResponse } from "@/common/interface/response.interface";

export interface UploadVerificationDocumentData {
  url: string;
}

/**
 * UploadVerificationDocumentUseCase
 * Synchronous, validated upload of a verification document. Unlike the
 * fire-and-forget queue upload, this returns the Cloudinary URL immediately
 * so the submit flow can attach it to a verification submission right away.
 * Allowed types: PDF, JPEG, PNG (max 10MB).
 */
@Injectable()
export class UploadVerificationDocumentUseCase {
  private readonly logger = new StructuredLogger(
    UploadVerificationDocumentUseCase.name,
  );

  private readonly ALLOWED_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png",
  ];
  private readonly MAX_SIZE = 10 * 1024 * 1024; // 10MB

  constructor(private readonly cloudinaryService: CloudinaryService) {}

  async execute(input: {
    userId: string;
    file: UploadedFileData;
  }): Promise<IApiResponse<UploadVerificationDocumentData>> {
    const { file } = input;

    if (!this.ALLOWED_TYPES.includes(file.mimetype)) {
      return ResponseBuilder.error(
        createBadRequestError("Invalid file type. Allowed: PDF, JPEG, PNG"),
      );
    }

    if (file.size > this.MAX_SIZE) {
      return ResponseBuilder.error(
        createBadRequestError("File size exceeds 10MB limit"),
      );
    }

    try {
      const result = await this.cloudinaryService.uploadFile(file, "documents");

      this.logger.info("Verification document uploaded", {
        userId: input.userId,
        publicId: result.public_id,
      });

      return ResponseBuilder.success(
        { url: result.secure_url },
        "Document uploaded",
      );
    } catch (error) {
      this.logger.error(
        "Verification document upload failed",
        error instanceof Error ? error : new Error("unknown error"),
      );
      return ResponseBuilder.internalError("Failed to upload document");
    }
  }
}
