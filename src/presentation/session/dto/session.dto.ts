import { IsString, IsNotEmpty } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class SessionResponseDto {
  @ApiProperty()
  session_id: string;

  @ApiProperty()
  device_info: string;

  @ApiProperty()
  ip_address: string;

  @ApiProperty()
  created_at: string;

  @ApiPropertyOptional()
  last_accessed_at?: string;

  @ApiProperty()
  expires_at: string;

  @ApiProperty()
  is_active: boolean;
}

export class SessionIdParamsDto {
  @ApiProperty({ example: "sess_abc123" })
  @IsString()
  @IsNotEmpty()
  sessionId!: string;
}
