import { IsString, IsUUID, IsNotEmpty, IsOptional } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class UploadAvatarDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({ type: "string", format: "binary" })
  file!: any;
}

export class UploadDocumentDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({ type: "string", format: "binary" })
  file!: any;

  @ApiPropertyOptional({ example: "documents" })
  @IsOptional()
  @IsString()
  folder?: string;
}
