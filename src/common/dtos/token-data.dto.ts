import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

/**
 * Token Data DTO - EXACTLY matches proto TokenData
 * Used in auth responses for JWT token information
 */
export class TokenDataDto {
  @ApiProperty({
    description: "JWT access token",
    example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  })
  @IsString()
  access_token: string;

  @ApiProperty({
    description: "JWT refresh token",
    example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  })
  @IsString()
  refresh_token: string;

  @ApiProperty({
    description: "Token expiration time (ISO string)",
    example: "2023-12-20T20:00:00Z",
  })
  @IsString()
  expires_at: string;

  @ApiProperty({
    description: "Token type",
    example: "Bearer",
  })
  @IsString()
  token_type: string;
}

/**
 * Session Data DTO - EXACTLY matches proto SessionData
 * Used in auth responses for session information
 */
export class SessionDataDto {
  @ApiProperty({
    description: "Unique session identifier",
    example: "sess_2NkZlhFhOk3QWE9c7X6mR8vT4sB",
  })
  @IsString()
  session_id: string;

  @ApiProperty({
    description: "User ID associated with session",
    example: "user_2NkZlhFhOk3QWE9c7X6mR8vT4sB",
  })
  @IsString()
  user_id: string;

  @ApiProperty({
    description: "Device information",
    example: "Chrome 120.0.0 / macOS 14.1.1",
  })
  @IsString()
  device_info: string;

  @ApiProperty({
    description: "Client IP address",
    example: "192.168.1.100",
  })
  @IsString()
  ip_address: string;

  @ApiProperty({
    description: "Session creation timestamp (ISO string)",
    example: "2023-12-19T20:00:00Z",
  })
  @IsString()
  created_at: Date;

  @ApiProperty({
    description: "Session expiration timestamp (ISO string)",
    example: "2023-12-26T20:00:00Z",
  })
  @IsString()
  expires_at: Date;

  @ApiProperty({
    description: "Whether session is currently active",
    example: true,
  })
  is_active: boolean;
}
