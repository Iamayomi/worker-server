import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiConsumes,
  ApiBody,
} from "@nestjs/swagger";
import { Request } from "express";
import { UploadAvatarUseCase } from "@/domain/upload/use-cases/upload-avatar.usecase";
import { UploadDocumentUseCase } from "@/domain/upload/use-cases/upload-document.usecase";
import { UploadCvUseCase } from "@/domain/upload/use-cases/upload-cv.usecase";
import { UploadChatFileUseCase } from "@/domain/upload/use-cases/upload-chat-file.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { OptionalBearerTokenGuard } from "@/infrastructure/auth/guards/optional-bearer-token.guard";
import { HttpUserId } from "@/common/decorators/auth.decorator";
import { UploadedFileData } from "@/common";

@ApiTags("Upload")
@Controller("upload")
@ApiBearerAuth()
export class UploadController {
  constructor(
    private readonly uploadAvatarUseCase: UploadAvatarUseCase,
    private readonly uploadDocumentUseCase: UploadDocumentUseCase,
    private readonly uploadCvUseCase: UploadCvUseCase,
    private readonly uploadChatFileUseCase: UploadChatFileUseCase,
  ) {}

  @Post("avatar")
  @UseGuards(BearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
      fileFilter: (_req, file, cb) => {
        const allowedTypes = [
          "image/jpeg",
          "image/png",
          "image/gif",
          "image/webp",
        ];
        if (!allowedTypes.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              "Invalid file type. Allowed: JPEG, PNG, GIF, WEBP",
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  @ApiOperation({ summary: "Upload user avatar" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: {
        file: {
          type: "string",
          format: "binary",
          description: "Image file (JPEG, PNG, GIF, WEBP) - Max 5MB",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Avatar uploaded successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid file type or size",
  })
  async uploadAvatar(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    if (!file) {
      throw new BadRequestException("No file uploaded");
    }

    const fileData: UploadedFileData = {
      fieldname: file.fieldname,
      originalname: file.originalname,
      encoding: file.encoding,
      mimetype: file.mimetype,
      buffer: file.buffer,
      size: file.size,
    };

    return this.uploadAvatarUseCase.execute({
      userId: req.user.userId,
      file: fileData,
    });
  }

  @Post("document")
  @UseGuards(BearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
      fileFilter: (_req, file, cb) => {
        const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
        if (!allowedTypes.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              "Invalid file type. Allowed: PDF, JPEG, PNG",
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  @ApiOperation({ summary: "Upload document (PDF, image)" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: {
        file: {
          type: "string",
          format: "binary",
          description: "Document file (PDF, JPEG, PNG) - Max 10MB",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Document uploaded successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid file type or size",
  })
  async uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    if (!file) {
      throw new BadRequestException("No file uploaded");
    }

    const fileData: UploadedFileData = {
      fieldname: file.fieldname,
      originalname: file.originalname,
      encoding: file.encoding,
      mimetype: file.mimetype,
      buffer: file.buffer,
      size: file.size,
    };

    return this.uploadDocumentUseCase.execute({
      userId: req.user.userId,
      file: fileData,
    });
  }

  @Post("chat")
  @UseGuards(BearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
      fileFilter: (_req, file, cb) => {
        const allowedTypes = [
          "image/jpeg",
          "image/png",
          "image/gif",
          "image/webp",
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
        if (!allowedTypes.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              "Invalid file type. Allowed: images, PDF, Word, Excel, PowerPoint, CSV, TXT, RTF, ZIP",
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  @ApiOperation({
    summary: "Upload a chat attachment",
    description:
      "Uploads a file to attach to a chat message and returns its URL and metadata. Supports images, PDF, Office docs, text and ZIP up to 20MB.",
  })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: {
        file: {
          type: "string",
          format: "binary",
          description:
            "File to attach (images, PDF, Word, Excel, PowerPoint, CSV, TXT, RTF, ZIP) - Max 20MB",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "File uploaded successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid file type or size",
  })
  async uploadChatFile(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    if (!file) {
      throw new BadRequestException("No file uploaded");
    }

    const fileData: UploadedFileData = {
      fieldname: file.fieldname,
      originalname: file.originalname,
      encoding: file.encoding,
      mimetype: file.mimetype,
      buffer: file.buffer,
      size: file.size,
    };

    return this.uploadChatFileUseCase.execute({
      userId: req.user.userId,
      file: fileData,
    });
  }

  @Post("cv")
  @UseGuards(OptionalBearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
      fileFilter: (_req, file, cb) => {
        if (file.mimetype !== "application/pdf") {
          return cb(
            new BadRequestException(
              "Invalid file type. Only PDF files are allowed",
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  @ApiOperation({
    summary: "Upload CV (PDF)",
    description:
      "Uploads a CV as a PDF and returns its URL. Works for guests (no token) as well as authenticated users.",
  })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: {
        file: {
          type: "string",
          format: "binary",
          description: "PDF file - Max 10MB",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "CV uploaded successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid file type or size",
  })
  async uploadCv(
    @UploadedFile() file: Express.Multer.File,
    @HttpUserId() userId: string | undefined,
  ) {
    if (!file) {
      throw new BadRequestException("No file uploaded");
    }

    const fileData: UploadedFileData = {
      fieldname: file.fieldname,
      originalname: file.originalname,
      encoding: file.encoding,
      mimetype: file.mimetype,
      buffer: file.buffer,
      size: file.size,
    };

    return this.uploadCvUseCase.execute({
      userId,
      file: fileData,
    });
  }
}
