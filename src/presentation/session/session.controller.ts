import {
  Controller,
  Get,
  Delete,
  Param,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from "@nestjs/swagger";
import { Request } from "express";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { ResponseBuilder } from "@/common/responses";
import { SessionIdParamsDto } from "./dto/session.dto";

@ApiTags("Sessions")
@Controller("sessions")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Get()
  @ApiOperation({
    summary: "Get all active sessions",
    description: `
    **List User Sessions**

    Returns all active sessions for the authenticated user.

    **Use Cases:**
    - Show "Active Sessions" in security settings
    - Detect suspicious logins from unknown devices
    - Allow users to manage their sessions

    **Response:**
    - Returns array of session objects with device info, IP, and timestamps
    - Current session is included in the list
    `,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Sessions retrieved successfully",
  })
  async getSessions(@Req() req: Request) {
    const sessions = await this.sessionService.getUserSessions(req.user.userId);
    return ResponseBuilder.success(
      { sessions },
      "Sessions retrieved successfully",
    );
  }

  @Delete(":sessionId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Revoke a specific session",
    description: `
    **Revoke Session**

    Invalidates a specific session by ID.

    **Use Cases:**
    - User logs out from a specific device
    - Revoke access from a lost/stolen device
    - Admin revoking user session

    **Security:**
    - Users can only revoke their own sessions
    - Current session cannot be revoked via this endpoint (use logout)
    `,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Session revoked successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Session not found",
  })
  async revokeSession(
    @Req() req: Request,
    @Param() params: SessionIdParamsDto,
  ) {
    // Verify session belongs to the requesting user
    const session = await this.sessionService.validateSession(params.sessionId);
    if (!session || session.user_id !== req.user.userId) {
      return ResponseBuilder.notFound("Session not found");
    }

    await this.sessionService.invalidateSession(params.sessionId);
    return ResponseBuilder.success(null, "Session revoked successfully");
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Revoke all sessions except current",
    description: `
    **Revoke All Sessions**

    Invalidates all sessions for the authenticated user except the current one.

    **Use Cases:**
    - "Log out everywhere" feature
    - Security breach response
    - Password change — force re-authentication on all devices

    **Security:**
    - Current session remains active
    - All other sessions are immediately invalidated
    `,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "All other sessions revoked",
  })
  async revokeAllSessions(@Req() req: Request) {
    // Resolve the current session from the access token JTI so it is preserved
    // while every other session (and its tokens) is revoked.
    const currentSession = req.user?.jti
      ? await this.sessionService.getSessionByJti(req.user.jti)
      : null;
    const currentSessionId = currentSession?.session_id;

    const sessions = await this.sessionService.getUserSessions(req.user.userId);
    for (const session of sessions) {
      if (session.session_id !== currentSessionId) {
        await this.sessionService.invalidateSession(session.session_id);
      }
    }

    return ResponseBuilder.success(
      null,
      "All other sessions revoked successfully",
    );
  }
}
