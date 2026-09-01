import {
  IsString,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsEmail,
  Matches,
  MaxLength,
  IsObject,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { EmailTemplateCategory, EmailTemplateStatus } from "@/common";

export class ListEmailTemplatesQueryDto {
  @ApiPropertyOptional({ enum: EmailTemplateCategory })
  @IsOptional()
  @IsEnum(EmailTemplateCategory)
  category?: EmailTemplateCategory;

  @ApiPropertyOptional({ enum: EmailTemplateStatus })
  @IsOptional()
  @IsEnum(EmailTemplateStatus)
  status?: EmailTemplateStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}

export class GetEmailTemplateParamsDto {
  @ApiProperty()
  @IsString()
  id: string;
}

export class CreateEmailTemplateBodyDto {
  @ApiProperty({ example: "Email Verification" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: "email-verification" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Matches(/^[a-z0-9-]+$/, {
    message: "key must contain only lowercase letters, numbers, and hyphens",
  })
  key: string;

  @ApiProperty({ enum: EmailTemplateCategory })
  @IsEnum(EmailTemplateCategory)
  category: EmailTemplateCategory;

  @ApiProperty({ example: "Verify Your Email Address" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  subject: string;

  @ApiProperty({ example: "<h1>Hi {{name}}</h1><p>Your code is {{code}}</p>" })
  @IsString()
  @IsNotEmpty()
  html_content: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  text_content?: string;

  @ApiPropertyOptional({ enum: EmailTemplateStatus })
  @IsOptional()
  @IsEnum(EmailTemplateStatus)
  status?: EmailTemplateStatus;
}

export class UpdateEmailTemplateBodyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ enum: EmailTemplateCategory })
  @IsOptional()
  @IsEnum(EmailTemplateCategory)
  category?: EmailTemplateCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  subject?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  html_content?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  text_content?: string;

  @ApiPropertyOptional({ enum: EmailTemplateStatus })
  @IsOptional()
  @IsEnum(EmailTemplateStatus)
  status?: EmailTemplateStatus;
}

export class DeleteEmailTemplateParamsDto {
  @ApiProperty()
  @IsString()
  id: string;
}

export class PreviewEmailTemplateBodyDto {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty({ example: { name: "John", code: "123456" } })
  @IsObject()
  variables: Record<string, string>;
}

export class SendTestEmailBodyDto {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty({ example: "test@example.com" })
  @IsEmail()
  to: string;

  @ApiProperty({ example: { name: "John", code: "123456" } })
  @IsObject()
  variables: Record<string, string>;
}
