import { IsEnum, IsIn, IsNotEmpty, IsUUID } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { VerificationStatus } from "@/common";

export class ReviewClientVerificationDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({
    enum: VerificationStatus,
    description:
      "New verification status. Only 'verified' or 'rejected' can be set by an admin.",
    example: VerificationStatus.VERIFIED,
  })
  @IsEnum(VerificationStatus)
  @IsIn([VerificationStatus.VERIFIED, VerificationStatus.REJECTED])
  decision!: VerificationStatus;
}
