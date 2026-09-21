import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { Request } from "express";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { UploadedFileData } from "@/common";
import { GetMyVerificationUseCase } from "@/domain/user-document/use-cases/get-my-verification.usecase";
import { SubmitVerificationUseCase } from "@/domain/user-document/use-cases/submit-verification.usecase";
import { UploadVerificationDocumentUseCase } from "@/domain/user-document/use-cases/upload-verification-document.usecase";
import { SubmitVerificationDto } from "./dto/document-verification.dto";

@ApiTags("Verification")
@Controller("verification")
export class DocumentVerificationController {
  constructor(
    private readonly getMyVerificationUseCase: GetMyVerificationUseCase,
    private readonly submitVerificationUseCase: SubmitVerificationUseCase,
    private readonly uploadVerificationDocumentUseCase: UploadVerificationDocumentUseCase,
  ) {}

  @Get()
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      "Get my document-verification state + badge eligibility (tier, price, purchase possible)",
  })
  mine(@Req() req: Request) {
    return this.getMyVerificationUseCase.execute(req.user.userId);
  }

  @Post("upload")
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
  @ApiBearerAuth()
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: {
        file: {
          type: "string",
          format: "binary",
          description: "Verification document (PDF, JPEG, PNG) - Max 10MB",
        },
      },
    },
  })
  @ApiOperation({
    summary:
      "Upload a verification document and get back a URL for the submit step",
  })
  uploadDocument(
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

    return this.uploadVerificationDocumentUseCase.execute({
      userId: req.user.userId,
      file: fileData,
    });
  }

  @Post()
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      "Submit documents for verification (the free gate before badge purchase)",
  })
  submit(@Req() req: Request, @Body() dto: SubmitVerificationDto) {
    return this.submitVerificationUseCase.execute({
      userId: req.user.userId,
      documentUrls: dto.documentUrls,
      documentTypes: dto.documentTypes,
      notes: dto.notes,
    });
  }
}
