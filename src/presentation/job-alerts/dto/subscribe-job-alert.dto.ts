import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, MaxLength } from "class-validator";

export class SubscribeJobAlertDto {
  @ApiProperty({
    description: "Email address to receive job alert notifications",
    example: "you@company.com",
    maxLength: 320,
  })
  @IsEmail()
  @MaxLength(320)
  email!: string;
}
