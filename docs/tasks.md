# Implementation Tasks

## Audit Summary

### Completed Enum Cleanup

| Action | File | Details |
|--------|------|---------|
| ✅ Deleted | `src/common/enums/http.enum.ts` | Redundant with NestJS's `@nestjs/common` `HttpStatus` |
| ✅ Deleted | `Role` enum in `role.enum.ts` | Duplicate of `UserRole` |
| ✅ Deleted | `AdminPortalRole` enum in `role.enum.ts` | Duplicate of `UserRole` |
| ✅ Removed | `INACTIVE` from `UserStatus` | Not needed — `PENDING_VERIFICATION` for new users, `SUSPENDED` for disabled |
| ✅ Removed | `PASSWORD_SET` from `UserStatus` | Temporary state, handled by `registration_status` field |
| ✅ Removed | `DELETED` from `UserStatus` | Handled by soft delete (`deleted_at` column) |

### Blast Radius: Remaining Enum Changes

**`UserRole`** — Referenced in 10 files:

| File | Usage |
|---|---|
| `src/common/enums/role.enum.ts:1` | Definition |
| `src/common/utils/admin-privileges.utils.ts:2,26` | `UserRole.ADMIN` check |
| `src/infrastructure/auth/guards/roles.guard.ts:2,17` | `UserRole[]` type |
| `src/infrastructure/auth/guards/admin.guard.ts:2,17` | `UserRole[]` type (duplicate) |
| `src/presentation/admin/admin.controller.ts:19,26` | `UserRole.ADMIN` decorator |
| `src/domain/user/entities/user.entity.ts:1,16,52` | Default role, getter |
| `src/domain/user/interface/user.interface.ts:1,12,29,48` | Type definitions |
| `src/infrastructure/database/user/user.repository.ts:11,47,108` | Default role, mapping |
| `src/domain/auth/use-cases/register.usecase.ts:2,66` | Default `UserRole.USER` |
| `src/domain/auth/use-cases/google-auth.usecase.ts:4,93` | Default `UserRole.USER` |

**`UserStatus`** — Referenced in 6 files:

| File | Usage |
|---|---|
| `src/common/enums/user-status.enum.ts:1` | Definition |
| `src/domain/user/use-cases/suspend-user.usecase.ts:2,26,35` | Check/set `SUSPENDED` |
| `src/domain/user/use-cases/activate-user.usecase.ts:2,26,35` | Check/set `ACTIVE` |
| `src/domain/user/entities/user.entity.ts:1,15,48` | Default status, getter |
| `src/domain/user/interface/user.interface.ts:1,11,28` | Type definitions |
| `src/infrastructure/database/user/user.repository.ts:11,48,107` | Default status, mapping |

**`canUserLogin`** — Used in 1 file:
- `src/domain/auth/use-cases/login.usecase.ts:12,47`

**`isUserActive`** — Defined but unused outside `user-status.enum.ts`

**`OtpType`** — Add `INVITATION` value:
- `src/common/enums/otp.enum.ts:1` — Definition

**`EmailTemplateName`** — Add `TEAM_INVITATION` value:
- `src/common/templates/email.templates.ts` — Add template

### Existing Infrastructure to Reuse

| Component | Location | Reuse |
|---|---|---|
| Base entity | `infrastructure/database/base/base-entity.ts` | Extend for profile entities |
| Base repository | `infrastructure/database/base/base.repository.ts` | `TypeOrmBaseRepository` available |
| JWT generation | `infrastructure/auth/jwt/jwt-generation.service.ts` | Update to include `accountType` |
| JWT validation | `infrastructure/auth/jwt/jwt-validation.service.ts` | No changes needed |
| BearerTokenGuard | `infrastructure/auth/guards/bearer-token.guard.ts` | Update `UserContext` to add `accountType` |
| RolesGuard | `infrastructure/auth/guards/roles.guard.ts` | Update for single `role` field |
| Session service | `infrastructure/auth/session/session.service.ts` | No changes needed |
| Password utils | `common/utils/password.utils.ts` | No changes needed |
| OTP utils | `common/utils/otp.util.ts` | No changes needed |
| OTP entity/repo | `domain/otp/` | No changes needed |
| Event publisher | `infrastructure/events/publishers/auth.publisher.ts` | Add `accountType` to events |
| Event subscriber | `infrastructure/events/subscribers/auth.subscriber.ts` | Update welcome message |
| Email handler | `infrastructure/events/handlers/email.handler.ts` | No changes needed |
| Email templates | `common/templates/email.templates.ts` | Add account-type-specific templates |
| Redis cache | `infrastructure/cache/redis-cache.service.ts` | No changes needed |
| Resend service | `infrastructure/resend/resend.service.ts` | No changes needed |
| OTP service | `domain/otp/` | Reuse for invitation token |
| Base entity | `infrastructure/database/base/base-entity.ts` | Extend for AuditLog entity |
| Base repository | `infrastructure/database/base/base.repository.ts` | Extend for AuditLog repository |

### New Files to Create

**Invitation Flow:**
1. `domain/auth/use-cases/invite-user.usecase.ts` — Admin sends invitation
2. `domain/auth/use-cases/accept-invite.usecase.ts` — User accepts invitation
3. `presentation/auth/dto/invite-user.dto.ts` — DTO for invitation
4. `presentation/auth/dto/accept-invite.dto.ts` — DTO for accepting invite

**Audit Logging:**
5. `domain/audit/interface/audit-log.interface.ts` — AuditLogProps, CreateAuditLogInput
6. `domain/audit/entities/audit-log.entity.ts` — Domain entity
7. `domain/audit/interface/audit-log.repository.interface.ts` — Repository interface
8. `domain/audit/audit.module.ts` — Audit module
9. `domain/audit/audit-log.service.ts` — Service for creating logs
10. `infrastructure/database/audit-log/audit-log.entity.ts` — TypeORM entity
11. `infrastructure/database/audit-log/audit-log.repository.ts` — Repository implementation
12. `infrastructure/common/middleware/request-metadata.middleware.ts` — Capture IP/UA
13. `common/constants/audit-actions.constant.ts` — Action constants

### Critical Observations

1. **`verify-email.usecase.ts:79`** — Uses `status: "active" as any` (hardcoded string, not enum). New enum values must be uppercase to match.
2. **`google-auth.usecase.ts:80,104`** — Same `status: "active" as any` pattern.
3. **`admin.guard.ts`** — Is an exact duplicate of `roles.guard.ts`. Can be deleted.
4. **`User` TypeORM entity** — Uses `simple-array` for `roles`. Will be replaced with single `role` column.
5. **`BearerTokenGuard`** — Attaches `roles` array to `request.user`. Will change to single `role`.
6. **`RolesGuard`** — Uses `user.roles?.includes(role)`. Will change to `user.role === role`.
7. **No profile tables exist** — All profile data must be created from scratch.
8. **Invitation role validation** — Inviter can only invite users with equal or lower roles (e.g., CLIENT_ADMIN cannot invite CLIENT_OWNER).

---

## Phase 1: Enums & Core Types

### Task 1.1 — Create AccountType enum

**Create** `src/common/enums/account-type.enum.ts`:

```typescript
export enum AccountType {
  TALENT = "TALENT",
  CLIENT = "CLIENT",
  PARTNER = "PARTNER",
}
```

### Task 1.2 — Create RegistrationStatus enum

**Create** `src/common/enums/registration-status.enum.ts`:

```typescript
export enum RegistrationStatus {
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
}
```

### Task 1.3 — Replace UserRole enum

**Modify** `src/common/enums/role.enum.ts`:

```typescript
export enum UserRole {
  TALENT = "TALENT",

  CLIENT_OWNER = "CLIENT_OWNER",
  CLIENT_ADMIN = "CLIENT_ADMIN",
  CLIENT_RECRUITER = "CLIENT_RECRUITER",

  PARTNER_OWNER = "PARTNER_OWNER",
  PARTNER_ADMIN = "PARTNER_ADMIN",
  PARTNER_MEMBER = "PARTNER_MEMBER",

  SUPER_ADMIN = "SUPER_ADMIN",
  SUPPORT = "SUPPORT",
  MODERATOR = "MODERATOR",
}
```

Delete `Role` and `AdminPortalRole` enums from this file.

### Task 1.4 — Replace UserStatus enum

**Modify** `src/common/enums/user-status.enum.ts`:

```typescript
export enum UserStatus {
  PENDING_VERIFICATION = "PENDING_VERIFICATION",
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  BLOCKED = "BLOCKED",
  INVITED = "INVITED",
}

export const isUserActive = (status: UserStatus): boolean => {
  return status === UserStatus.ACTIVE;
};

export const canUserLogin = (status: UserStatus): boolean => {
  return (
    status === UserStatus.ACTIVE ||
    status === UserStatus.PENDING_VERIFICATION ||
    status === UserStatus.INVITED
  );
};
```

`INVITED` is needed because admins can invite users to the platform. Invited users can log in but must complete their profile.

### Task 1.5 — Update enum exports

**Modify** `src/common/enums/index.ts` — Remove http.enum export, add new enums:

```typescript
// Remove: export * from "./http.enum";
export * from "./account-type.enum";
export * from "./registration-status.enum";
```

### Task 1.6 — Add collection names

**Modify** `src/common/enums/collection.enum.ts` — Add:

```typescript
TALENT_PROFILES = "talent_profiles",
CLIENT_PROFILES = "client_profiles",
PARTNER_PROFILES = "partner_profiles",
```

**Files modified:** 5 existing + 2 created

---

## Phase 2: User Entity & Repository Update

### Task 2.1 — Update UserProps interface

**Modify** `src/domain/user/interface/user.interface.ts`:

Replace entire file with:

```typescript
import { UserStatus, UserRole, AccountType, RegistrationStatus } from "@/common";

export interface UserProps {
  id?: string;
  email: string;
  password_hash?: string;
  account_type: AccountType;
  role: UserRole;
  registration_step: number;
  registration_status: RegistrationStatus;
  email_verified: boolean;
  phone_verified: boolean;
  status: UserStatus;
  invited_by?: string;
  invited_at?: Date;
  last_login_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface UserResponse {
  id: string;
  email: string;
  accountType: AccountType;
  role: UserRole;
  registrationStep: number;
  registrationStatus: RegistrationStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  status: UserStatus;
  invitedBy?: string;
  invitedAt?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserInput {
  email: string;
  password?: string;
  account_type: AccountType;
  role: UserRole;
  invited_by?: string;
}

export interface UpdateUserInput {
  status?: UserStatus;
  email_verified?: boolean;
  phone_verified?: boolean;
  registration_step?: number;
  registration_status?: RegistrationStatus;
  last_login_at?: Date;
}
```

### Task 2.2 — Update User domain entity

**Modify** `src/domain/user/entities/user.entity.ts`:

Replace entire file. Key changes:
- Remove `full_name`, `username`, `phone`, `avatar_url`, `provider`, `provider_id`, `language`, `roles` (array)
- Add `account_type`, `role` (single), `registration_step`, `registration_status`, `email_verified`, `phone_verified`
- Update `create()` defaults: `status=PENDING_VERIFICATION`, `registration_step=1`, `registration_status=IN_PROGRESS`, `email_verified=false`, `phone_verified=false`
- Update `toJSON()` to use camelCase response fields

### Task 2.3 — Update User TypeORM entity

**Modify** `src/infrastructure/database/user/user.entity.ts`:

Replace columns. Remove: `full_name`, `username`, `phone`, `roles` (simple-array), `avatar_url`, `provider`, `provider_id`, `language`.

Add/update:

```typescript
@Column({ type: "varchar", length: 20 })
account_type: string;

@Column({ type: "varchar", length: 30 })
role: string;

@Column({ type: "smallint", default: 1 })
registration_step: number;

@Column({ type: "varchar", length: 20, default: "IN_PROGRESS" })
registration_status: string;

@Column({ type: "boolean", default: false })
email_verified: boolean;

@Column({ type: "boolean", default: false })
phone_verified: boolean;

@Column({ type: "varchar", length: 20, default: "PENDING_VERIFICATION" })
status: string;

@Column({ type: "uuid", nullable: true })
invited_by: string;

@Column({ type: "timestamp", nullable: true })
invited_at: Date;
```

Keep: `id`, `email`, `password_hash`, `is_email_verified` (rename to `email_verified`), `last_login_at`, `created_at`, `updated_at`, `deleted_at`.

### Task 2.4 — Update UserRepository

**Modify** `src/infrastructure/database/user/user.repository.ts`:

Update `create()`:
- Accept `account_type`, `role` from input
- Set defaults: `registration_step=1`, `registration_status="IN_PROGRESS"`, `email_verified=false`, `phone_verified=false`, `status="PENDING_VERIFICATION"`

Update `toDomain()`:
- Map new columns to domain entity

Update `save()`:
- Map new fields from snapshot

**Files modified:** 4 existing

---

## Phase 2B: Invitation Flow

### Task 2B.1 — Add INVITATION to OtpType

**Modify** `src/common/enums/otp.enum.ts`:

```typescript
export enum OtpType {
  EMAIL_VERIFICATION = "email_verification",
  PASSWORD_RESET = "password_reset",
  LOGIN = "login",
  INVITATION = "invitation",
}
```

### Task 2B.2 — Add INVITATION to EmailTemplateName

**Modify** `src/common/enums/email-template.enum.ts`:

```typescript
export enum EmailTemplateName {
  EMAIL_VERIFICATION = "emailVerification",
  PASSWORD_RESET = "passwordReset",
  WELCOME = "welcomeEmail",
  NEW_DEVICE_LOGIN = "newDeviceLogin",
  APPLICATION_CONFIRMATION = "applicationConfirmation",
  INTERVIEW_INVITATION = "interviewInvitation",
  OFFER_LETTER = "offerLetter",
  REJECTION = "rejectionEmail",
  TEAM_INVITATION = "teamInvitation",
}
```

### Task 2B.3 — Create InviteUserUseCase

**Create** `src/domain/auth/use-cases/invite-user.usecase.ts`:

```typescript
// Input: { email, account_type, role, invited_by }
// Steps:
// 1. Check if user already exists (by email)
// 2. Create user with status=INVITED, invited_by, invited_at
// 3. Generate invitation OTP (OtpType.INVITATION)
// 4. Send invitation email with token
// 5. Return success

// Guards: Only CLIENT_ADMIN, CLIENT_RECRUITER, PARTNER_ADMIN, PARTNER_OWNER can invite
// Role validation:
//   - CLIENT_OWNER/CLIENT_ADMIN can invite CLIENT_ADMIN, CLIENT_RECRUITER
//   - PARTNER_OWNER/PARTNER_ADMIN can invite PARTNER_ADMIN, PARTNER_MEMBER
```

### Task 2B.4 — Create AcceptInviteUseCase

**Create** `src/domain/auth/use-cases/accept-invite.usecase.ts`:

```typescript
// Input: { token, password, profile_data }
// Steps:
// 1. Validate OTP token (OtpType.INVITATION)
// 2. Find user by email from OTP record
// 3. Verify user status is INVITED
// 4. Update user: password_hash, status=ACTIVE, registration_status=COMPLETED, email_verified=true
// 5. Create profile based on account_type (talent/client/partner)
// 6. Delete OTP record
// 7. Generate tokens and return
```

### Task 2B.5 — Create invitation email template

**Modify** `src/common/templates/email.templates.ts` — Add `teamInvitation` template:

```typescript
teamInvitation: {
  subject: "You've been invited to join {{platformName}}",
  html: `... invitation email with accept button ...`,
}
```

### Task 2B.6 — Update AuthController

**Modify** `src/presentation/auth/auth.controller.ts`:

Add endpoints:
```typescript
@Post("invite")
@UseGuards(BearerTokenGuard, RolesGuard)
@Roles(UserRole.CLIENT_OWNER, UserRole.CLIENT_ADMIN, UserRole.PARTNER_OWNER, UserRole.PARTNER_ADMIN)
async invite(@Body() dto: InviteUserDto) { ... }

@Post("accept-invite")
async acceptInvite(@Body() dto: AcceptInviteDto) { ... }
```

### Task 2B.7 — Register use cases in AuthModule

**Modify** `src/domain/auth/auth.module.ts`:

```typescript
providers: [
  ...,
  InviteUserUseCase,
  AcceptInviteUseCase,
]
```

**Files modified:** 3 existing, 2 created, 1 email template updated

---

## Phase 2C: Audit Logging

### Task 2C.1 — Add audit_logs collection

**Modify** `src/common/enums/collection.enum.ts`:

```typescript
export enum Collections {
  OTP_CODES = "otp_codes",
  USERS = "users",
  CONVERSATIONS = "conversations",
  CONVERSATION_PARTICIPANTS = "conversation_participants",
  MESSAGES = "messages",
  NOTIFICATIONS = "notifications",
  EMAIL_LOGS = "email_logs",
  AUDIT_LOGS = "audit_logs",
}
```

### Task 2C.2 — Create AuditLog interface

**Create** `src/domain/audit/interface/audit-log.interface.ts`:

```typescript
export interface AuditLogProps {
  id?: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: Date;
}

export interface CreateAuditLogInput {
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
}
```

### Task 2C.3 — Create AuditLog domain entity

**Create** `src/domain/audit/entities/audit-log.entity.ts`:

Follow User entity pattern:
- Private constructor
- `create()` static factory method
- `fromPersistence()` for loading from DB
- `snapshot()` for persistence
- `toJSON()` for API response

### Task 2C.4 — Create AuditLog repository interface

**Create** `src/domain/audit/interface/audit-log.repository.interface.ts`:

```typescript
export interface IAuditLogRepository {
  findById(id: string): Promise<AuditLog | null>;
  findByUserId(userId: string): Promise<AuditLog[]>;
  findByEntity(entityType: string, entityId: string): Promise<AuditLog[]>;
  findByAction(action: string): Promise<AuditLog[]>;
  create(log: AuditLog): Promise<AuditLog>;
}
```

### Task 2C.5 — Create AuditLog TypeORM entity

**Create** `src/infrastructure/database/audit-log/audit-log.entity.ts`:

```typescript
@Entity("audit_logs")
export class AuditLogEntity extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 100 })
  action: string;

  @Column({ type: "varchar", length: 50 })
  entity_type: string;

  @Column({ type: "uuid" })
  entity_id: string;

  @Column({ type: "jsonb", nullable: true })
  metadata: Record<string, any>;

  @Column({ type: "varchar", length: 45, nullable: true })
  ip_address: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  user_agent: string;
}
```

### Task 2C.6 — Create AuditLog repository

**Create** `src/infrastructure/database/audit-log/audit-log.repository.ts`:

Extend `TypeOrmBaseRepository` with AuditLog-specific methods.

### Task 2C.7 — Create AuditLog module

**Create** `src/domain/audit/audit.module.ts`:

```typescript
@Module({
  imports: [TypeOrmModule.forFeature([AuditLogEntity])],
  providers: [AuditLogRepository, AuditLogService],
  exports: [AuditLogService],
})
export class AuditModule {}
```

### Task 2C.8 — Create AuditLogService

**Create** `src/domain/audit/audit-log.service.ts`:

```typescript
@Injectable()
export class AuditLogService {
  constructor(
    private readonly auditLogRepository: AuditLogRepository,
  ) {}

  async log(input: CreateAuditLogInput): Promise<void> {
    const auditLog = AuditLog.create(input);
    await this.auditLogRepository.create(auditLog);
  }
}
```

### Task 2C.9 — Create request metadata middleware

**Create** `src/infrastructure/common/middleware/request-metadata.middleware.ts`:

```typescript
// Attaches ip_address and user_agent to request object
// Used by audit log to capture request context
@Injectable()
export class RequestMetadataMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    req["ip_address"] = req.ip || req.headers["x-forwarded-for"];
    req["user_agent"] = req.headers["user-agent"];
    next();
  }
}
```

### Task 2C.10 — Define audit action constants

**Create** `src/common/constants/audit-actions.constant.ts`:

```typescript
export const AuditActions = {
  // Auth
  AUTH_LOGIN: "auth.login",
  AUTH_LOGOUT: "auth.logout",
  AUTH_PASSWORD_RESET: "auth.password_reset",
  AUTH_EMAIL_VERIFIED: "auth.email_verified",

  // Admin
  ADMIN_USER_INVITED: "admin.user_invited",
  ADMIN_USER_SUSPENDED: "admin.user_suspended",
  ADMIN_USER_ACTIVATED: "admin.user_activated",
  ADMIN_ROLE_CHANGED: "admin.role_changed",

  // Profile
  PROFILE_UPDATED: "profile.updated",
  PROFILE_COMPLETED: "profile.completed",

  // Jobs
  JOB_CREATED: "job.created",
  JOB_PUBLISHED: "job.published",
  JOB_CLOSED: "job.closed",

  // Applications
  APPLICATION_SUBMITTED: "application.submitted",
  APPLICATION_WITHDRAWN: "application.withdrawn",
  APPLICATION_STATUS_CHANGED: "application.status_changed",
} as const;
```

### Task 2C.11 — Register audit module globally

**Modify** `src/app.module.ts`:

```typescript
imports: [
  AuditModule,
  // ... other modules
]
```

**Files modified:** 1 existing, 9 created

---

## Phase 3: Auth Flow Updates

### Task 3.1 — Update JWT payload

**Modify** `src/infrastructure/auth/types/jwt-payload.interface.ts`:

```typescript
export interface JwtPayload {
  sub: string;
  email?: string;
  accountType?: string;
  role?: string;
  iat?: number;
  exp?: number;
  jti?: string;
  token_type?: string;
  [key: string]: unknown;
}
```

### Task 3.2 — Update JwtGenerationService

**Modify** `src/infrastructure/auth/jwt/jwt-generation.service.ts`:

Update `generateTokens` signature:

```typescript
async generateTokens(user: {
  id: string;
  email: string;
  accountType: string;
  role: string;
}): Promise<...>
```

Update `accessPayload`:

```typescript
const accessPayload: JwtPayload = {
  sub: user.id,
  email: user.email,
  accountType: user.accountType,
  role: user.role,
  iat: now,
  jti: uuidv4(),
};
```

Update `refreshPayload` similarly.

### Task 3.3 — Update BearerTokenGuard

**Modify** `src/infrastructure/auth/guards/bearer-token.guard.ts`:

Update `UserContext` interface:

```typescript
export interface UserContext {
  userId: string;
  email?: string;
  accountType?: string;
  role?: string;
  sub: string;
  iss?: string;
  aud?: string;
  exp?: number;
  iat?: number;
  [key: string]: any;
}
```

Update `request.user` assignment to include `accountType` and `role` from payload.

### Task 3.4 — Update RolesGuard

**Modify** `src/infrastructure/auth/guards/roles.guard.ts`:

Change from array check to single role check:

```typescript
canActivate(ctx: ExecutionContext): boolean {
  const requiredRoles = this.reflector.get<string[]>(ROLES_KEY, ctx.getHandler());
  if (!requiredRoles || requiredRoles.length === 0) return true;

  const { user } = ctx.switchToHttp().getRequest<Request>();
  if (!user) throw new UnauthorizedException();

  return requiredRoles.includes(user.role);
}
```

### Task 3.5 — Delete duplicate admin.guard.ts

**Delete** `src/infrastructure/auth/guards/admin.guard.ts` (exact duplicate of roles.guard.ts).

### Task 3.6 — Update LoginUseCase

**Modify** `src/domain/auth/use-cases/login.usecase.ts`:

Update `generateTokens` call:

```typescript
const tokens = await this.jwtService.generateTokens({
  id: user.id,
  email: user.email,
  accountType: user.account_type,
  role: user.role,
});
```

Update response to include `accountType`:

```typescript
return ResponseBuilder.success({
  user: {
    id: user.id,
    email: user.email,
    accountType: user.account_type,
    role: user.role,
  },
  tokens: { ... },
  session_id: session.session_id,
}, "Login successful");
```

### Task 3.7 — Update RefreshTokenUseCase

**Modify** `src/domain/auth/use-cases/refresh-token.usecase.ts`:

Update `generateTokens` call (line 53-58):

```typescript
const tokens = await this.jwtService.generateTokens({
  id: user.id,
  email: user.email,
  accountType: user.account_type,
  role: user.role,
});
```

### Task 3.8 — Update GoogleAuthUseCase

**Modify** `src/domain/auth/use-cases/google-auth.usecase.ts`:

- Remove `import { UserRole }` (line 4)
- Update user creation to require `account_type` and `role` from input or default to TALENT
- Update `generateTokens` call (line 108-113)
- Remove `full_name`, `avatar_url`, `provider`, `provider_id` references
- Update `status: "active" as any` to `status: UserStatus.ACTIVE`

### Task 3.9 — Update VerifyEmailUseCase

**Modify** `src/domain/auth/use-cases/verify-email.usecase.ts`:

- Line 79: Change `status: "active" as any` to `status: UserStatus.ACTIVE`
- Line 78: Change `is_email_verified: true` to `email_verified: true`

### Task 3.10 — Update AdminPrivilegesUtils

**Modify** `src/common/utils/admin-privileges.utils.ts`:

Replace to use new `UserRole` enum:

```typescript
static hasAdminPrivileges(user: any): boolean {
  const adminRoles = [
    UserRole.SUPER_ADMIN,
    UserRole.SUPPORT,
    UserRole.MODERATOR,
  ];
  return adminRoles.includes(user.role);
}
```

### Task 3.11 — Update AdminController

**Modify** `src/presentation/admin/admin.controller.ts`:

- Line 26: Change `UserRole.ADMIN` to `UserRole.SUPER_ADMIN`

### Task 3.12 — Update EventPublisher

**Modify** `src/infrastructure/events/publishers/auth.publisher.ts`:

Update `userRegistered` to accept `accountType`:

```typescript
async userRegistered(
  userId: string,
  email: string,
  accountType: string,
  fullName?: string,
  correlationId?: string,
)
```

### Task 3.13 — Update AuthSubscriber

**Modify** `src/infrastructure/events/subscribers/auth.subscriber.ts`:

Update welcome message to include account type context.

**Files modified:** 13 existing, 1 deleted

---

## Phase 4: Profile Entities (New)

### Task 4.1 — Talent Profile

**Create** `src/domain/profile/interface/talent-profile.interface.ts`:

```typescript
export interface TalentProfileProps {
  id?: string;
  user_id: string;
  first_name: string;
  last_name: string;
  country?: string;
  phone?: string;
  professional_title?: string;
  bio?: string;
  years_of_experience?: number;
  employment_type?: string;
  work_preference?: string;
  skills?: string[];
  resume_url?: string;
  portfolio_url?: string;
  linkedin_url?: string;
  avatar_url?: string;
  created_at: Date;
  updated_at: Date;
}
```

**Create** `src/domain/profile/entities/talent-profile.entity.ts` — Domain entity following User entity pattern (private constructor, `create()`, `fromPersistence()`, `snapshot()`, `toJSON()`).

**Create** `src/domain/profile/interface/talent-profile.repository.interface.ts`:

```typescript
export interface ITalentProfileRepository {
  findById(id: string): Promise<TalentProfile | null>;
  findByUserId(userId: string): Promise<TalentProfile | null>;
  create(profile: TalentProfile): Promise<TalentProfile>;
  save(profile: TalentProfile): Promise<TalentProfile>;
}
```

### Task 4.2 — Client Profile

**Create** similar files for client profile:

Fields: `id`, `user_id`, `company_name`, `industry`, `company_size`, `website`, `country`, `company_description`, `logo_url`, `contact_first_name`, `contact_last_name`, `phone`, `verification_status`, `created_at`, `updated_at`.

### Task 4.3 — Partner Profile

**Create** similar files for partner profile:

Fields: `id`, `user_id`, `organization_name`, `partner_type`, `website`, `country`, `description`, `logo_url`, `contact_first_name`, `contact_last_name`, `phone`, `verification_status`, `created_at`, `updated_at`.

### Task 4.4 — TypeORM profile entities

**Create** `src/infrastructure/database/profile/talent-profile.entity.ts`:

```typescript
@Entity(Collections.TALENT_PROFILES)
@Unique(["user_id"])
@Index(["user_id"])
export class TalentProfile extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 100 })
  first_name: string;

  @Column({ type: "varchar", length: 100 })
  last_name: string;

  // ... remaining columns
}
```

Note: Extend `BaseEntity` from `infrastructure/database/base/base-entity.ts` to get `id`, `created_at`, `updated_at`, `deleted_at`, `version` for free.

Create similar entities for `ClientProfile` and `PartnerProfile`.

### Task 4.5 — Profile repositories

**Create** `src/infrastructure/database/profile/talent-profile.repository.ts`:

Follow `UserRepository` pattern: inject TypeORM repository, implement domain repository interface, map between TypeORM entity and domain entity using `toDomain()`.

Create similar repositories for `ClientProfileRepository` and `PartnerProfileRepository`.

### Task 4.6 — Register in DatabaseModule

**Modify** `src/infrastructure/database/database.module.ts`:

1. Import 3 new TypeORM entities
2. Import 3 new repositories
3. Add to `TypeOrmModule.forFeature([...])`
4. Create DI tokens: `TALENT_PROFILE_REPOSITORY`, `CLIENT_PROFILE_REPOSITORY`, `PARTNER_PROFILE_REPOSITORY`
5. Add providers and exports

**Files created:** 9 new files
**Files modified:** 1 existing

---

## Phase 5: Registration Use Cases (New)

### Task 5.1 — RegisterTalentUseCase (Step 1)

**Create** `src/domain/auth/use-cases/register-talent.usecase.ts`:

Input: `email`, `password`, `firstName`, `lastName`, `country`, `phone?`

Flow:
1. Validate input
2. Check email uniqueness via `userRepo.findByEmail()`
3. Hash password via `PasswordUtils.hash()`
4. Create user: `account_type=TALENT`, `role=TALENT`, `registration_step=1`, `registration_status=IN_PROGRESS`
5. Create talent profile with personal info
6. Emit `userRegistered` event
7. Return `{ registrationId, nextStep: 2 }`

### Task 5.2 — CompleteTalentProfileUseCase (Step 2)

**Create** `src/domain/auth/use-cases/complete-talent-profile.usecase.ts`:

Input: `userId` (from token), professional info

Flow:
1. Load user by ID
2. Verify `registration_step=1` and `registration_status=IN_PROGRESS`
3. Load talent profile by userId
4. Update talent profile with professional info
5. Update user: `registration_step=2`, `registration_status=COMPLETED`
6. Generate OTP for email verification
7. Emit events
8. Generate JWT tokens (user is now fully registered)
9. Create session
10. Return tokens + user data

### Task 5.3 — RegisterClientUseCase (Step 1)

**Create** `src/domain/auth/use-cases/register-client.usecase.ts`:

Input: `email`, `password`, `contactFirstName`, `contactLastName`, `phone`, `country`

Flow:
1. Validate input
2. Check email uniqueness
3. Hash password
4. Create user: `account_type=CLIENT`, `role=CLIENT_OWNER`, `registration_step=1`, `registration_status=IN_PROGRESS`
5. Create client profile with contact info
6. Emit events
7. Return `{ registrationId, nextStep: 2 }`

### Task 5.4 — CompleteClientProfileUseCase (Step 2)

**Create** `src/domain/auth/use-cases/complete-client-profile.usecase.ts`:

Input: `userId` (from token), company info

Flow:
1. Load user, verify step 1
2. Load client profile
3. Update with company info
4. Mark completed
5. Generate OTP, tokens, session
6. Return tokens + user data

### Task 5.5 — RegisterPartnerUseCase (single step)

**Create** `src/domain/auth/use-cases/register-partner.usecase.ts`:

Input: all partner info in one request

Flow:
1. Validate input
2. Check email uniqueness
3. Hash password
4. Create user: `account_type=PARTNER`, `role=PARTNER_OWNER`, `registration_status=COMPLETED`
5. Create partner profile
6. Generate OTP, tokens, session
7. Return tokens + user data

### Task 5.6 — Update AuthModule

**Modify** `src/domain/auth/auth.module.ts`:

Add new use cases to providers and exports:

```typescript
const useCases = [
  RegisterTalentUseCase,
  CompleteTalentProfileUseCase,
  RegisterClientUseCase,
  CompleteClientProfileUseCase,
  RegisterPartnerUseCase,
  LoginUseCase,
  RefreshTokenUseCase,
  LogoutUseCase,
  ForgotPasswordUseCase,
  ResetPasswordUseCase,
  VerifyEmailUseCase,
  GoogleAuthUseCase,
];
```

### Task 5.7 — Delete old RegisterUseCase

**Delete** `src/domain/auth/use-cases/register.usecase.ts`

**Update** `src/domain/auth/use-cases/index.ts` to remove old export.

**Files created:** 5 new use cases
**Files modified:** 1 existing
**Files deleted:** 1

---

## Phase 6: Registration DTOs & Controller

### Task 6.1 — Create registration DTOs

**Create** `src/presentation/auth/dto/register-talent.dto.ts`:

```typescript
export class RegisterTalentDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) password: string;
  @ApiProperty() @IsString() @MaxLength(100) firstName: string;
  @ApiProperty() @IsString() @MaxLength(100) lastName: string;
  @ApiProperty() @IsString() @MaxLength(100) country: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
}
```

**Create** `src/presentation/auth/dto/complete-talent-profile.dto.ts`:

```typescript
export class CompleteTalentProfileDto {
  @ApiProperty() @IsString() professionalTitle: string;
  @ApiProperty() @IsNumber() yearsOfExperience: number;
  @ApiProperty({ type: [String] }) @IsArray() skills: string[];
  @ApiProperty() @IsString() employmentType: string;
  @ApiProperty() @IsString() workPreference: string;
  @ApiPropertyOptional() @IsOptional() @IsString() resumeUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() portfolioUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() linkedinUrl?: string;
}
```

**Create** `src/presentation/auth/dto/register-client.dto.ts`
**Create** `src/presentation/auth/dto/complete-client-profile.dto.ts`
**Create** `src/presentation/auth/dto/register-partner.dto.ts`

**Modify** `src/presentation/auth/dto/index.ts` — Export new DTOs.

### Task 6.2 — Update AuthController

**Modify** `src/presentation/auth/auth.controller.ts`:

Add new endpoints:

```typescript
// Talent Registration
@Public() @Post("register/talent")
async registerTalent(@Body() dto: RegisterTalentDto, @Req() req: Request)

@Public() @Post("register/talent/profile")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
async completeTalentProfile(@Body() dto: CompleteTalentProfileDto, @HttpUser() user)

// Client Registration
@Public() @Post("register/client")
async registerClient(@Body() dto: RegisterClientDto, @Req() req: Request)

@Public() @Post("register/client/company")
@UseGuards(BearerTokenGuard)
@ApiBearerAuth()
async completeClientProfile(@Body() dto: CompleteClientProfileDto, @HttpUser() user)

// Partner Registration
@Public() @Post("register/partner")
async registerPartner(@Body() dto: RegisterPartnerDto, @Req() req: Request)
```

Note: Step 2 endpoints use `BearerTokenGuard` because the user already has a token from step 1. The `@HttpUser()` decorator extracts the user from the JWT.

**Files created:** 5 DTOs
**Files modified:** 2 existing

---

## Phase 7: Profile Module & Controllers

### Task 7.1 — Create ProfileModule

**Create** `src/domain/profile/profile.module.ts`:

```typescript
@Module({
  providers: [],
  exports: [],
})
export class ProfileModule {}
```

**Modify** `src/domain/domain.module.ts` — Import `ProfileModule`.

### Task 7.2 — Create TalentProfileController

**Create** `src/presentation/profile/talent-profile.controller.ts`:

```typescript
@ApiTags("Talent Profile")
@Controller("talent")
@UseGuards(BearerTokenGuard)
export class TalentProfileController {
  @Get("profile") async getProfile(@HttpUserId() userId: string)
  @Patch("profile") async updateProfile(@HttpUserId() userId: string, @Body() dto)
  @Patch("skills") async updateSkills(@HttpUserId() userId: string, @Body() dto)
  @Patch("resume") async updateResume(@HttpUserId() userId: string, @Body() dto)
  @Patch("preferences") async updatePreferences(@HttpUserId() userId: string, @Body() dto)
  @Patch("avatar") async updateAvatar(@HttpUserId() userId: string, @Body() dto)
}
```

### Task 7.3 — Create ClientProfileController

**Create** `src/presentation/profile/client-profile.controller.ts`:

```typescript
@ApiTags("Client Profile")
@Controller("client")
@UseGuards(BearerTokenGuard)
export class ClientProfileController {
  @Get("profile")
  @Patch("profile")
  @Patch("company")
  @Patch("logo")
  @Post("verification")
}
```

### Task 7.4 — Create PartnerProfileController

**Create** `src/presentation/profile/partner-profile.controller.ts`:

```typescript
@ApiTags("Partner Profile")
@Controller("partner")
@UseGuards(BearerTokenGuard)
export class PartnerProfileController {
  @Get("profile")
  @Patch("profile")
  @Patch("logo")
  @Post("verification")
}
```

### Task 7.5 — Register controllers

**Modify** `src/presentation/presentation.module.ts`:

Add controllers:

```typescript
controllers: [
  AuthController,
  UserController,
  AdminController,
  SessionController,
  UploadController,
  TalentProfileController,
  ClientProfileController,
  PartnerProfileController,
],
```

**Files created:** 4 new files
**Files modified:** 3 existing

---

## Phase 8: User Module Cleanup

### Task 8.1 — Update UserController

**Modify** `src/presentation/user/user.controller.ts`:

- Keep `GET /users/me` and `GET /users/:id`
- Remove `PATCH /users/me` (profile updates move to profile controllers)

### Task 8.2 — Update UpdateUserDto

**Modify** `src/presentation/user/dto/user.dto.ts`:

Remove `full_name`, `username`, `avatar_url`, `language`. Keep only fields relevant to the new user model (or delete if not needed).

### Task 8.3 — Update UpdateUserUseCase

**Modify** `src/domain/user/use-cases/update-user.usecase.ts`:

Remove username uniqueness check. Update to work with new `UpdateUserInput`.

### Task 8.4 — Update all User use cases

**Modify** these files to use new enum values:
- `src/domain/user/use-cases/suspend-user.usecase.ts` — `UserStatus.SUSPENDED` (already uppercase, no change needed)
- `src/domain/user/use-cases/activate-user.usecase.ts` — `UserStatus.ACTIVE` (already uppercase, no change needed)

### Task 8.5 — Update GetUserUseCase

**Modify** `src/domain/user/use-cases/get-user.usecase.ts` — Ensure it returns the new user shape.

### Task 8.6 — Update GetCurrentUserUseCase

**Modify** `src/domain/user/use-cases/get-current-user.usecase.ts` — Ensure it returns the new user shape.

**Files modified:** 6 existing

---

## Phase 9: Database Migration

### Task 9.1 — Generate migration

Run:

```bash
pnpm db:generate
```

This will detect entity changes and generate a migration.

### Task 9.2 — Review generated migration

The migration should:

1. **Add columns to `users`**: `account_type`, `role`, `registration_step`, `registration_status`, `email_verified`, `phone_verified`
2. **Migrate data**: Set `account_type='TALENT'`, `role='TALENT'`, `status='ACTIVE'` for existing users
3. **Drop columns**: `full_name`, `username`, `phone`, `avatar_url`, `provider`, `provider_id`, `language`, `roles`
4. **Drop old `is_email_verified`** column (replaced by `email_verified`)
5. **Create `talent_profiles`** table
6. **Create `client_profiles`** table
7. **Create `partner_profiles`** table

### Task 9.3 — Run migration

```bash
pnpm db:migrate
```

---

## Phase 10: Event & Email Updates

### Task 10.1 — Update event interface

**Modify** `src/infrastructure/events/event.interface.ts`:

Add `accountType` field to `UserRegisteredEvent`:

```typescript
export class UserRegisteredEvent extends DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly accountType: string,
    public readonly fullName?: string,
    correlationId?: string,
  ) { super(correlationId); }
}
```

### Task 10.2 — Update email handler

**Modify** `src/infrastructure/events/handlers/email.handler.ts`:

Update `sendWelcomeEmail` to accept and use `accountType` for personalized welcome messages.

### Task 10.3 — Add email template enum values

**Modify** `src/common/enums/email-template.enum.ts`:

Add if needed for account-type-specific templates.

**Files modified:** 3 existing

---

## Phase 11: Testing

### Task 11.1 — Unit tests for new registration use cases

Create tests:
- `RegisterTalentUseCase` — step 1 creates user + profile, returns registrationId
- `CompleteTalentProfileUseCase` — step 2 updates profile, returns tokens
- `RegisterClientUseCase` — step 1 creates user + profile
- `CompleteClientProfileUseCase` — step 2 updates profile, returns tokens
- `RegisterPartnerUseCase` — single step creates user + profile + tokens

### Task 11.2 — Unit tests for login

Update login tests to verify `accountType` and `role` in response and JWT.

### Task 11.3 — E2E tests

Create integration tests for:
- Complete talent registration flow
- Complete client registration flow
- Complete partner registration flow
- Login for each account type
- Registration with duplicate email (should fail)
- Registration with missing fields (should fail)

### Task 11.4 — Lint and build

```bash
pnpm lint
pnpm build
```

Fix all type errors and linting issues.

---

## Implementation Order

| Phase | Tasks | Dependencies | Estimated Changes |
|---|---|---|---|
| 1. Enums & Core Types | 1.1–1.6 | None | 5 modified, 2 created |
| 2. User Entity & Repository | 2.1–2.4 | Phase 1 | 4 modified |
| 3. Auth Flow Updates | 3.1–3.13 | Phase 1–2 | 13 modified, 1 deleted |
| 4. Profile Entities | 4.1–4.6 | Phase 1 | 9 created, 1 modified |
| 5. Registration Use Cases | 5.1–5.7 | Phase 2–4 | 5 created, 1 modified, 1 deleted |
| 6. Registration DTOs & Controller | 6.1–6.2 | Phase 5 | 5 created, 2 modified |
| 7. Profile Module & Controllers | 7.1–7.5 | Phase 4 | 4 created, 3 modified |
| 8. User Module Cleanup | 8.1–8.6 | Phase 2–3 | 6 modified |
| 9. Database Migration | 9.1–9.3 | Phase 2, 4 | Migration file |
| 10. Event & Email Updates | 10.1–10.3 | Phase 5 | 3 modified |
| 11. Testing | 11.1–11.4 | All phases | Test files |

**Total files created:** ~25
**Total files modified:** ~40
**Total files deleted:** 2
