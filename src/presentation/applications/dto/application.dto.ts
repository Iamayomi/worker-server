import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsUUID,
  IsNotEmpty,
  Min,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ApplicationStatus, Currency } from "@/common";

export class CreateApplicationDto {
  @ApiProperty({ example: "uuid-of-job" })
  @IsUUID()
  jobId!: string;

  @ApiPropertyOptional({ example: "I am very interested in this role..." })
  @IsOptional()
  @IsString()
  coverLetter?: string;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  proposedRate?: number;

  @ApiPropertyOptional({ enum: Currency, example: Currency.USD })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;
}

export class UpdateApplicationStatusDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({
    enum: ApplicationStatus,
    example: ApplicationStatus.REVIEWING,
  })
  @IsEnum(ApplicationStatus)
  status!: ApplicationStatus;
}

export class ApplicationIdParamsDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  id!: string;
}

export class ListApplicationsQueryDto {
  @ApiPropertyOptional({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  jobId?: string;
}
