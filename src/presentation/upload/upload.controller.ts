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
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UploadedFileData } from "@/common";

@ApiTags("Upload")
@Controller("upload")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class UploadController {
  constructor(
    private readonly uploadAvatarUseCase: UploadAvatarUseCase,
    private readonly uploadDocumentUseCase: UploadDocumentUseCase,
  ) {}

  @Post("avatar")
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
}
