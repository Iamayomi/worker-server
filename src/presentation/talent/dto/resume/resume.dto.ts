import { IsString, IsOptional, IsBoolean, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateResumeDto {
  @ApiProperty({ example: "My Resume 2026" })
  @IsString()
  @MaxLength(255)
  name!: string;

  @ApiProperty({ example: "https://storage.example.com/resumes/abc123.pdf" })
  @IsString()
  fileUrl!: string;

  @ApiPropertyOptional({ example: "application/pdf" })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  fileType?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
