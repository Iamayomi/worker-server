import { IsString, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class MicrosoftAuthDto {
  @ApiProperty({
    description:
      "Microsoft ID token obtained from Microsoft Sign-In client-side flow",
    example: "eyJhbGciOiJSUzI1NiIs...",
  })
  @IsString()
  @IsNotEmpty()
  id_token!: string;
}
