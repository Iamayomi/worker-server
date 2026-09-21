import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
} from "class-validator";
import {
  DocumentType,
  VerificationDecision,
  VerificationStatus,
} from "@/common";

export class SubmitVerificationDto {
  @IsArray()
  @ArrayMinSize(1, { message: "At least one document URL is required" })
  @IsString({ each: true })
  documentUrls!: string[];

  @IsOptional()
  @IsArray()
  @IsEnum(DocumentType, { each: true })
  @ArrayMinSize(1)
  documentTypes?: DocumentType[];

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ListAdminVerificationsQueryDto {
  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsEnum(VerificationStatus, {
    message: "status must be one of: unverified, pending, verified, rejected",
  })
  status?: VerificationStatus;
}

export class ReviewVerificationDto {
  @IsEnum(VerificationDecision, {
    message: "decision must be approve or reject",
  })
  decision!: VerificationDecision;

  @IsOptional()
  @IsString()
  note?: string;
}
