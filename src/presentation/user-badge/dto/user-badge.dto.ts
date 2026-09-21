import { IsString } from "class-validator";

export class VerifyBadgeQueryDto {
  @IsString()
  tx_ref!: string;
}
