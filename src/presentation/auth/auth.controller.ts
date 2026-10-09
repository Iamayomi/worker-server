import {
  Controller,
  Post,
  Body,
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
  ApiBody,
} from "@nestjs/swagger";
import { Request } from "express";
import { LoginUseCase } from "@/domain/auth/use-cases/login.usecase";
import { RefreshTokenUseCase } from "@/domain/auth/use-cases/refresh-token.usecase";
import { LogoutUseCase } from "@/domain/auth/use-cases/logout.usecase";
import { ForgotPasswordUseCase } from "@/domain/auth/use-cases/forgot-password.usecase";
import { ResetPasswordUseCase } from "@/domain/auth/use-cases/reset-password.usecase";
import { ChangePasswordUseCase } from "@/domain/auth/use-cases/change-password.usecase";
import { VerifyEmailUseCase } from "@/domain/auth/use-cases/verify-email.usecase";
import { GoogleAuthUseCase } from "@/domain/auth/use-cases/google-auth.usecase";
import { MicrosoftAuthUseCase } from "@/domain/auth/use-cases/microsoft-auth.usecase";
import { InviteUserUseCase } from "@/domain/user/use-cases/invite-user.usecase";
import { AcceptInviteUseCase } from "@/domain/auth/use-cases/accept-invite.usecase";
import { ResendVerificationUseCase } from "@/domain/auth/use-cases/resend-verification.usecase";
import { RegisterTalentUseCase } from "@/domain/auth/use-cases/register-talent.usecase";
import { RegisterClientUseCase } from "@/domain/auth/use-cases/register-client.usecase";
import { CompleteTalentProfileUseCase } from "@/domain/auth/use-cases/complete-talent-profile.usecase";
import { CompleteClientProfileUseCase } from "@/domain/auth/use-cases/complete-client-profile.usecase";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { Public } from "@/common/decorators/auth.decorator";
import { HttpUser, HttpUserId } from "@/common/decorators/auth.decorator";
import { RequireTurnstile } from "@/common/decorators/turnstile.decorator";
import { UserRole, UserStatus, AccountType, AuthProvider } from "@/common";
import {
  LoginDto,
  RefreshTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  VerifyEmailDto,
  GoogleAuthDto,
  MicrosoftAuthDto,
  InviteUserDto,
  AcceptInviteDto,
  ResendVerificationDto,
  LogoutDto,
  RegisterTalentDto,
  RegisterClientDto,
  CompleteTalentRegistrationDto,
  CompleteClientRegistrationDto,
} from "./dto";
import { UserContext } from "@/infrastructure/auth/guards/bearer-token.guard";

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly forgotPasswordUseCase: ForgotPasswordUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly verifyEmailUseCase: VerifyEmailUseCase,
    private readonly googleAuthUseCase: GoogleAuthUseCase,
    private readonly microsoftAuthUseCase: MicrosoftAuthUseCase,
    private readonly inviteUserUseCase: InviteUserUseCase,
    private readonly acceptInviteUseCase: AcceptInviteUseCase,

    private readonly resendVerificationUseCase: ResendVerificationUseCase,
    private readonly registerTalentUseCase: RegisterTalentUseCase,
    private readonly registerClientUseCase: RegisterClientUseCase,
    private readonly completeTalentProfileUseCase: CompleteTalentProfileUseCase,
    private readonly completeClientProfileUseCase: CompleteClientProfileUseCase,
  ) {}

  // =====================================
  // REGISTRATION
  // =====================================

  @Public()
  @RequireTurnstile()
  @Post("register/talent")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Register a talent account",
    description: `
    **Talent Registration Flow**

    Creates a talent account and profile in a single step, then sends an email verification OTP.

    **Process:**
    1. Validates personal, authentication, and professional fields
    2. Checks email is not already registered
    3. Hashes the password
    4. Creates the user account (pending_verification)
    5. Creates the talent profile
    6. Generates a 6-digit email verification OTP (10-minute expiry)
    7. Returns the user and OTP reference

    **Next Step:**
    - Call \`POST /auth/verify-email\` with the \`reference\`, \`otp\`, and \`email\`
    - The user is automatically logged in after verification

    **Error Handling:**
    - \`400\`: Validation errors
    - \`409\`: Email already registered
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: RegisterTalentDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Talent registered successfully",
    schema: {
      example: {
        success: true,
        statusCode: 201,
        message:
          "Registration successful. Check your email for a verification code.",
        data: {
          user: {
            id: "uuid",
            email: "talent@example.com",
            accountType: AccountType.TALENT,
            roles: [UserRole.USER],
            status: UserStatus.PENDING_VERIFICATION,
            emailVerified: false,
          },
          otp_reference: "otp_email_verification_...",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Email already registered",
  })
  async registerTalent(@Body() dto: RegisterTalentDto, @Req() req: Request) {
    return this.registerTalentUseCase.execute(dto, {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  @Public()
  @RequireTurnstile()
  @Post("register/client")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Register a client account",
    description: `
    **Client Registration Flow**

    Creates a client account and company profile in a single step, then sends an email verification OTP.

    **Process:**
    1. Validates contact, authentication, and company fields
    2. Checks email is not already registered
    3. Hashes the password
    4. Creates the user account (pending_verification)
    5. Creates the client profile
    6. Generates a 6-digit email verification OTP (10-minute expiry)
    7. Returns the user and OTP reference

    **Next Step:**
    - Call \`POST /auth/verify-email\` with the \`reference\`, \`otp\`, and \`email\`
    - The user is automatically logged in after verification

    **Error Handling:**
    - \`400\`: Validation errors
    - \`409\`: Email already registered
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: RegisterClientDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Client registered successfully",
    schema: {
      example: {
        success: true,
        statusCode: 201,
        message:
          "Registration successful. Check your email for a verification code.",
        data: {
          user: {
            id: "uuid",
            email: "client@company.com",
            accountType: AccountType.CLIENT,
            roles: [UserRole.USER],
            status: UserStatus.PENDING_VERIFICATION,
            emailVerified: false,
          },
          otp_reference: "otp_email_verification_...",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Email already registered",
  })
  async registerClient(@Body() dto: RegisterClientDto, @Req() req: Request) {
    return this.registerClientUseCase.execute(dto, {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  // =====================================
  // LOGIN
  // =====================================

  @Public()
  @RequireTurnstile()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Login with email and password",
    description: `
    **User Login Flow**

    Authenticates user with email and password, returns JWT tokens.

    **Process:**
    1. Validates email format and password presence
    2. Looks up user by email
    3. Verifies password hash
    4. Checks account status (active, pending verification, suspended)
    5. Generates access + refresh tokens
    6. Creates session with device tracking
    7. Returns user data and tokens

    **Token Usage:**
    - \`access_token\`: Include in \`Authorization: Bearer <token>\` header
    - \`refresh_token\`: Use to obtain new access token when expired

    **Account Status Handling:**
    - \`pending_verification\`: Login allowed, but email verification required
    - \`active\`: Full access
    - \`suspended\`: Login blocked
    - \`inactive\`: Login blocked

    **Security:**
    - Failed login attempts are logged
    - Session tracks device info and IP address
    - Tokens are blacklisted on logout

    **Error Handling:**
    - \`400\`: Validation errors
    - \`401\`: Invalid credentials
    - \`403\`: Account suspended or locked
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Login successful",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: "Login successful",
        data: {
          user: {
            id: "uuid",
            email: "user@example.com",
            full_name: "John Doe",
            status: UserStatus.ACTIVE,
            is_email_verified: true,
          },
          tokens: {
            access_token: "eyJ...",
            refresh_token: "eyJ...",
            expires_in: 86400,
            token_type: "Bearer",
          },
          session_id: "sess_...",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "Invalid email or password",
  })
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.loginUseCase.execute(dto, {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  // =====================================
  // GOOGLE OAUTH
  // =====================================

  @Public()
  @Post("google")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Login with Google",
    description: `
    **Google OAuth Flow**

    Authenticates an existing user via Google OAuth.

    **Process:**
    1. Frontend authenticates user with Google and gets ID token
    2. Frontend sends Google ID token to this endpoint
    3. Backend validates the token and finds the user
    4. Returns JWT tokens

    **Only for existing accounts:**
    - Users must register via email/password flow first
    - Accounts missing the Google-authenticated email return an error
    - If email exists with password login: returns error
    - If email exists with Google login: logs in normally

    **Frontend Integration:**
    1. Use Google Sign-In SDK to get ID token
    2. Send \`id_token\` to this endpoint
    3. Handle response same as email/password login

    **Error Handling:**
    - \`400\`: Validation errors
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: GoogleAuthDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Google authentication successful",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: "Google authentication successful",
        data: {
          user: {
            id: "uuid",
            email: "user@gmail.com",
            full_name: "John Doe",
            avatar_url: "https://lh3.googleusercontent.com/...",
            status: UserStatus.ACTIVE,
            is_email_verified: true,
            provider: AuthProvider.GOOGLE,
          },
          tokens: {
            access_token: "eyJ...",
            refresh_token: "eyJ...",
            expires_in: 86400,
            token_type: "Bearer",
          },
          session_id: "sess_...",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Email registered with password — use email login",
  })
  async googleAuth(@Body() dto: GoogleAuthDto, @Req() req: Request) {
    return this.googleAuthUseCase.execute(dto, {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  @Public()
  @Post("microsoft")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Login with Microsoft",
    description: `
    **Microsoft OAuth Flow**

    Authenticates an existing user via Microsoft OAuth.

    **Process:**
    1. Frontend authenticates user with Microsoft and gets ID token
    2. Frontend sends Microsoft ID token to this endpoint
    3. Backend validates the token and finds the user
    4. Returns JWT tokens

    **Only for existing accounts:**
    - Users must register via email/password flow first
    - Accounts missing the Microsoft-authenticated email return an error

    **Error Handling:**
    - \`400\`: Validation errors
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: MicrosoftAuthDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Microsoft authentication successful",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid Microsoft token or no account found",
  })
  async microsoftAuth(@Body() dto: MicrosoftAuthDto, @Req() req: Request) {
    return this.microsoftAuthUseCase.execute(dto, {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  @Post("complete/talent-profile")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Complete a talent profile after Google sign-up",
    description: `
    **Complete Talent Profile Flow**

    Completes the professional profile for a talent account created via Google sign-up.

    **Process:**
    1. Validates professional fields
    2. Requires the user to be a TALENT account
    3. Updates the partial profile seeded at sign-up, or creates one if missing
    4. Marks terms as accepted
    5. Returns the updated user and talent profile

    **Error Handling:**
    - \`400\`: Validation errors, missing names, non-talent account
    - \`401\`: Missing or invalid bearer token
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: CompleteTalentRegistrationDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Talent profile completed successfully",
  })
  async completeTalentProfile(
    @Body() dto: CompleteTalentRegistrationDto,
    @HttpUserId() userId: string | undefined,
    @Req() req: Request,
  ) {
    return this.completeTalentProfileUseCase.execute(dto, userId || "", {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  @Post("complete/client-profile")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Complete a client profile after Google sign-up",
    description: `
    **Complete Client Profile Flow**

    Completes the company profile for a client account created via Google sign-up.

    **Process:**
    1. Validates company and contact fields
    2. Requires the user to be a CLIENT account
    3. Updates the partial profile seeded at sign-up, or creates one if missing
    4. Marks terms as accepted
    5. Returns the updated user and client profile

    **Error Handling:**
    - \`400\`: Validation errors, missing contact names, non-client account
    - \`401\`: Missing or invalid bearer token
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: CompleteClientRegistrationDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Client profile completed successfully",
  })
  async completeClientProfile(
    @Body() dto: CompleteClientRegistrationDto,
    @HttpUserId() userId: string | undefined,
    @Req() req: Request,
  ) {
    return this.completeClientProfileUseCase.execute(dto, userId || "", {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  // =====================================
  // TOKEN REFRESH
  // =====================================

  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Refresh access token",
    description: `
    **Token Refresh Flow**

    Exchange a valid refresh token for new access + refresh tokens.

    **Process:**
    1. Validates refresh token signature and expiry
    2. Blacklists the old refresh token (one-time use)
    3. Generates new access + refresh token pair
    4. Updates session mapping

    **Security:**
    - Refresh tokens are single-use (old token is blacklisted)
    - New refresh token issued with each refresh
    - Session remains active

    **Frontend Usage:**
    1. Call this endpoint when \`access_token\` expires (401 response)
    2. Store new tokens securely
    3. Retry the original failed request

    **Error Handling:**
    - \`400\`: Validation errors
    - \`401\`: Invalid or expired refresh token
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Token refreshed successfully",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: "Token refreshed successfully",
        data: {
          tokens: {
            access_token: "eyJ...",
            refresh_token: "eyJ...",
            expires_in: 86400,
            token_type: "Bearer",
          },
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "Invalid or expired refresh token",
  })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.refreshTokenUseCase.execute(dto);
  }

  // =====================================
  // LOGOUT
  // =====================================

  @Post("logout")
  @UseGuards(BearerTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Logout and invalidate tokens",
    description: `
    **Logout Flow**

    Invalidates current session and blacklists access token.

    **Process:**
    1. Validates access token
    2. Blacklists token (prevents reuse)
    3. Invalidates session
    4. Returns success

    **Security:**
    - Access token is blacklisted until expiry
    - Session is immediately invalidated
    - Refresh token for this session is also invalidated

    **Frontend Usage:**
    1. Clear stored tokens from local storage/secure storage
    2. Redirect to login screen
    3. Optionally call this endpoint for server-side invalidation

    **Error Handling:**
    - \`401\`: Invalid or missing token
    - \`500\`: Internal server error (but logout still succeeds)
    `,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Logged out successfully",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: "Logged out successfully",
        data: null,
      },
    },
  })
  async logout(@Req() req: Request) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace("Bearer ", "") || "";
    return this.logoutUseCase.execute({ access_token: token });
  }

  // =====================================
  // FORGOT PASSWORD
  // =====================================

  @Public()
  @RequireTurnstile()
  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Request password reset OTP",
    description: `
    **Forgot Password Flow**

    Sends a password reset OTP to the user's email.

    **Process:**
    1. Validates email format
    2. Checks if user exists (but doesn't reveal this)
    3. Invalidates any existing pending reset OTPs
    4. Generates new 6-digit OTP
    5. Stores OTP with 10-minute expiry
    6. Returns reference for reset password endpoint

    **Security:**
    - Always returns success (prevents email enumeration)
    - If email doesn't exist, no OTP is sent but response is same
    - Previous OTPs are invalidated when new one is generated

    **Development/Staging:**
    - OTP_FIXED_CODE may optionally set a fixed six-digit code for local development
    - OTP is included in response for debugging

    **Production:**
    - OTP is randomly generated 6-digit code
    - OTP is sent via email service
    - OTP is NOT included in response

    **Frontend Flow:**
    1. User enters email
    2. Call this endpoint
    3. Show "Check your email" message
    4. Navigate to OTP entry screen
    5. Use \`reference\` for reset password API call

    **Error Handling:**
    - \`400\`: Invalid email format
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Password reset OTP sent (or would be sent)",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: "If the email exists, a password reset OTP has been sent",
        data: {
          reference: "otp_password_reset_...",
        },
      },
    },
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    const useCaseDto: ForgotPasswordDto = { email: dto.email };
    return this.forgotPasswordUseCase.execute(useCaseDto);
  }

  // =====================================
  // RESET PASSWORD
  // =====================================

  @Public()
  @RequireTurnstile()
  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Reset password with OTP",
    description: `
    **Reset Password Flow**

    Resets user password using the OTP received via email.

    **Process:**
    1. Validates OTP reference and code
    2. Checks OTP expiry and attempt limits
    3. Verifies OTP code matches
    4. Hashes new password
    5. Updates user password
    6. Invalidates all user sessions (force re-login)
    7. Returns success

    **Security:**
    - OTP expires after 10 minutes
    - Maximum 3 attempts per OTP
    - All sessions are invalidated after password reset
    - User must login again on all devices

    **Frontend Flow:**
    1. User receives OTP via email
    2. User enters OTP and new password
    3. Call this endpoint with \`reference\`, \`otp\`, \`email\`, \`new_password\`
    4. Show success message
    5. Navigate to login screen

    **Error Handling:**
    - \`400\`: Invalid/expired OTP, password validation errors
    - \`404\`: OTP reference not found
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Password reset successfully",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message:
          "Password reset successfully. Please login with your new password.",
        data: null,
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid or expired OTP",
  })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    const useCaseDto: ResetPasswordDto = { ...dto };
    return this.resetPasswordUseCase.execute(useCaseDto);
  }

  // =====================================
  // CHANGE PASSWORD
  // =====================================

  @Post("change-password")
  @UseGuards(BearerTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Change or set password",
    description: `
    **Change / Set Password Flow**

    Updates the authenticated user's password.

    **Process:**
    1. If the account already has a password, \`current_password\` is required and verified
    2. If the account was created via Google (no password yet), \`current_password\` is omitted
       and a password is set so the user can also sign in with email and password
    3. Hashes and stores the new password

    **Security:**
    - Requires a valid access token
    - Current password must match when one already exists
    `,
  })
  @ApiBody({ type: ChangePasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Password updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Current password is incorrect or required",
  })
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @HttpUser() user: UserContext,
  ) {
    return this.changePasswordUseCase.execute({
      userId: user.userId,
      dto,
    });
  }

  // =====================================
  // VERIFY EMAIL
  // =====================================

  @Public()
  @RequireTurnstile()
  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Verify email with OTP",
    description: `
    **Email Verification Flow**

    Verifies user email address using the OTP sent during registration.

    **Process:**
    1. Validates OTP reference and code
    2. Checks OTP expiry and attempt limits
    3. Verifies OTP code matches
    4. Updates user email verification status
    5. Activates user account
    6. Returns success

    **Account Activation:**
    - User status changes from \`pending_verification\` to \`active\`
    - \`is_email_verified\` set to \`true\`
    - User can now access all features

    **Frontend Flow:**
    1. User receives OTP via email after registration
    2. User enters OTP on verification screen
    3. Call this endpoint with \`reference\`, \`otp\`, \`email\`
    4. Show success message
    5. Navigate to dashboard

    **Error Handling:**
    - \`400\`: Invalid/expired OTP
    - \`404\`: OTP reference not found
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: VerifyEmailDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Email verified successfully",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: "Email verified successfully",
        data: null,
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid or expired OTP",
  })
  async verifyEmail(@Body() dto: VerifyEmailDto, @Req() req: Request) {
    return this.verifyEmailUseCase.execute(dto, {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  // =====================================
  // RESEND VERIFICATION
  // =====================================

  @Public()
  @RequireTurnstile()
  @Post("resend-verification")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Resend email verification OTP",
    description:
      "Resends the email verification OTP to the user's email address. Invalidates any existing pending verification OTPs and generates a new one. Always returns success to prevent email enumeration.",
  })
  @ApiBody({ type: ResendVerificationDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Verification email resent if email exists",
  })
  async resendVerification(@Body() dto: ResendVerificationDto) {
    return this.resendVerificationUseCase.execute(dto.email);
  }

  // =====================================
  // INVITE USER
  // =====================================

  @Post("invite")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.CLIENT_OWNER, UserRole.CLIENT_ADMIN, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Invite a user to your organization",
    description: `
    **Invite User Flow**

    Sends an invitation email to a user to join your organization.

    **Allowed Roles:**
    - CLIENT_OWNER: Can invite CLIENT_ADMIN, CLIENT_RECRUITER
    - CLIENT_ADMIN: Can invite CLIENT_RECRUITER
    - ADMIN: Can invite ADMIN, SUPPORT, MODERATOR

    Note: SUPER_ADMIN cannot invite users; super admins add users directly
    via \`POST /users/add-user\`.

    **Process:**
    1. Validates email format and role
    2. Checks if user already exists
    3. Creates user with INVITED status
    4. Generates invitation OTP (valid for 7 days)
    5. Sends invitation email
    6. Returns user data and OTP reference

    **Frontend Flow:**
    1. Admin enters email and selects role
    2. Call this endpoint with Bearer token
    3. Show success message
    4. Invited user receives email with invitation link

    **Error Handling:**
    - \`400\`: Validation errors
    - \`401\`: Unauthorized
    - \`403\`: Insufficient permissions
    - \`409\`: Email already registered
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: InviteUserDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Invitation sent successfully",
    schema: {
      example: {
        success: true,
        statusCode: 201,
        message: "Invitation sent successfully",
        data: {
          user: {
            id: "uuid",
            email: "recruiter@company.com",
            accountType: AccountType.CLIENT,
            roles: [UserRole.CLIENT_RECRUITER],
            status: UserStatus.INVITED,
          },
          otp_reference: "otp_invitation_...",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Email already registered",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Insufficient permissions to invite this role",
  })
  async invite(@Body() dto: InviteUserDto, @Req() req: Request) {
    return this.inviteUserUseCase.execute(dto, {
      invited_by: req.user?.userId,
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }

  // =====================================
  // ACCEPT INVITE
  // =====================================

  @Public()
  @Post("accept-invite")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Accept an invitation and set up account",
    description: `
    **Accept Invite Flow**

    Accepts an invitation and sets up the user account.

    **Process:**
    1. Validates invitation token
    2. Checks token expiry (7 days)
    3. Verifies email matches invitation
    4. Updates user status to ACTIVE
    5. Sets password hash
    6. Generates JWT tokens
    7. Creates session
    8. Returns user data and tokens

    **Frontend Flow:**
    1. User clicks invitation link in email
    2. Frontend extracts token from URL
    3. User fills in password and profile info
    4. Call this endpoint with token and user data
    5. Redirect to dashboard

    **Error Handling:**
    - \`400\`: Invalid/expired token, validation errors
    - \`404\`: User not found
    - \`500\`: Internal server error
    `,
  })
  @ApiBody({ type: AcceptInviteDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Invitation accepted successfully",
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: "Invitation accepted successfully",
        data: {
          user: {
            id: "uuid",
            email: "recruiter@company.com",
            accountType: AccountType.CLIENT,
            role: UserRole.CLIENT_RECRUITER,
            status: UserStatus.ACTIVE,
          },
          tokens: {
            access_token: "eyJ...",
            refresh_token: "eyJ...",
            expires_in: 86400,
            token_type: "Bearer",
          },
          session_id: "sess_...",
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid or expired invitation token",
  })
  async acceptInvite(@Body() dto: AcceptInviteDto, @Req() req: Request) {
    return this.acceptInviteUseCase.execute(dto, {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    });
  }
}
