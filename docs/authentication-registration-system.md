# Authentication & Registration System Design

## 1. Overview

The platform supports three types of accounts:

- **Talent** — Individuals seeking jobs or freelance opportunities.
- **Client** — Companies or individuals hiring talent.
- **Partner** — Organizations collaborating with the platform, such as universities, recruitment agencies, training providers, NGOs, government agencies, and communities.

The system uses a single authentication system and three profile types.

## 2. Design Principles

- Single authentication system.
- One email = one user account.
- One user belongs to only one account type.
- Talent registration consists of 2 pages.
- Client registration consists of 2 pages.
- Partner registration consists of 1 page.
- Roles determine permissions.
- Account type determines business logic.
- Separate profile tables for each account type.
- Simple database structure with only four tables.

## 3. Database Structure

### 3.1 Tables

```
users
talent_profiles
client_profiles
partner_profiles
```

### 3.2 Database Relationship

```
                     users
                        │
        ┌───────────────┼───────────────┐
        │               │               │
        ▼               ▼               ▼

 talent_profiles  client_profiles  partner_profiles
```

Every user has exactly one profile.

### 3.3 Users Table

The `users` table stores authentication and authorization information.

```
users
------------------------------------------------------------

id                  UUID PRIMARY KEY

email               VARCHAR UNIQUE NOT NULL

password_hash       VARCHAR NOT NULL

account_type        ENUM
(
    'TALENT',
    'CLIENT',
    'PARTNER'
)

role                ENUM
(
    'TALENT',

    'CLIENT_OWNER',
    'CLIENT_ADMIN',
    'CLIENT_RECRUITER',

    'PARTNER_OWNER',
    'PARTNER_ADMIN',
    'PARTNER_MEMBER',

    'SUPER_ADMIN',
    'SUPPORT',
    'MODERATOR'
)

registration_step   SMALLINT

registration_status ENUM
(
    'IN_PROGRESS',
    'COMPLETED'
)

email_verified      BOOLEAN DEFAULT FALSE

phone_verified      BOOLEAN DEFAULT FALSE

status              ENUM
(
    'PENDING_VERIFICATION',
    'ACTIVE',
    'SUSPENDED',
    'BLOCKED'
)

last_login_at

created_at

updated_at
```

## 4. Account Types

```typescript
export enum AccountType {
  TALENT = "TALENT",
  CLIENT = "CLIENT",
  PARTNER = "PARTNER",
}
```

The account type determines:

- Registration flow
- Dashboard
- Profile model
- Available platform features

## 5. Roles

Roles define permissions.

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

Example:

```
ABC Technologies

John   → CLIENT_OWNER
Sarah  → CLIENT_RECRUITER
David  → CLIENT_ADMIN
```

## 6. User Status

```typescript
export enum UserStatus {
  PENDING_VERIFICATION = "PENDING_VERIFICATION",
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  BLOCKED = "BLOCKED",
}
```

## 7. Registration Status

```typescript
export enum RegistrationStatus {
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
}
```

## 8. Talent Profile

```
talent_profiles
-------------------------------------------------------

id

user_id UNIQUE

first_name

last_name

country

phone

professional_title

bio

years_of_experience

employment_type

work_preference

skills JSONB

resume_url

portfolio_url

linkedin_url

avatar_url

created_at

updated_at
```

## 9. Client Profile

```
client_profiles
-------------------------------------------------------

id

user_id UNIQUE

company_name

industry

company_size

website

country

company_description

logo_url

contact_first_name

contact_last_name

phone

verification_status

created_at

updated_at
```

## 10. Partner Profile

```
partner_profiles
-------------------------------------------------------

id

user_id UNIQUE

organization_name

partner_type

website

country

description

logo_url

contact_first_name

contact_last_name

phone

verification_status

created_at

updated_at
```

## 11. Registration Overview

```
                 Register

                     │

          Select Account Type

       ┌────────┼────────┐
       │        │        │

   Talent    Client   Partner

    2 Pages   2 Pages   1 Page
```

## 12. Talent Registration

### Page 1 — Personal Information

**Endpoint:**

```
POST /auth/register/talent
```

**Request:**

```json
{
  "email": "john@example.com",
  "password": "Password123!",
  "firstName": "John",
  "lastName": "Doe",
  "country": "Nigeria",
  "phone": "+234..."
}
```

**Backend Flow:**

```
Validate Request

↓

Ensure Email Is Unique

↓

Hash Password

↓

Create User

↓

accountType = TALENT

↓

role = TALENT

↓

registrationStep = 1

↓

registrationStatus = IN_PROGRESS

↓

Create Empty Talent Profile

↓

Save Personal Information

↓

Return Registration Session
```

**Response:**

```json
{
  "registrationId": "...",
  "nextStep": 2
}
```

### Page 2 — Professional Information

**Endpoint:**

```
POST /auth/register/talent/profile
```

**Request:**

```json
{
  "professionalTitle": "Backend Engineer",
  "yearsOfExperience": 4,
  "skills": ["Node.js", "NestJS", "PostgreSQL"],
  "employmentType": "FULL_TIME",
  "workPreference": "REMOTE",
  "resumeUrl": "...",
  "portfolioUrl": "...",
  "linkedinUrl": "..."
}
```

**Backend Flow:**

```
Load User

↓

Update Talent Profile

↓

registrationStep = 2

↓

registrationStatus = COMPLETED

↓

Send Verification Email

↓

Generate Access Token

↓

Generate Refresh Token

↓

Dashboard
```

## 13. Client Registration

### Page 1 — Account & Contact Information

**Endpoint:**

```
POST /auth/register/client
```

**Request:**

```json
{
  "email": "owner@company.com",
  "password": "Password123!",
  "contactFirstName": "John",
  "contactLastName": "Doe",
  "phone": "+234...",
  "country": "Nigeria"
}
```

**Backend Flow:**

```
Validate Request

↓

Ensure Email Is Unique

↓

Hash Password

↓

Create User

↓

accountType = CLIENT

↓

role = CLIENT_OWNER

↓

registrationStep = 1

↓

registrationStatus = IN_PROGRESS

↓

Create Empty Client Profile

↓

Save Contact Information

↓

Return Registration Session
```

**Response:**

```json
{
  "registrationId": "...",
  "nextStep": 2
}
```

### Page 2 — Company Information

**Endpoint:**

```
POST /auth/register/client/company
```

**Request:**

```json
{
  "companyName": "Acme Ltd",
  "industry": "FinTech",
  "companySize": "11-50",
  "website": "https://acme.com",
  "companyDescription": "We build fintech products."
}
```

**Backend Flow:**

```
Load User

↓

Update Client Profile

↓

registrationStep = 2

↓

registrationStatus = COMPLETED

↓

Send Verification Email

↓

Generate Access Token

↓

Generate Refresh Token

↓

Dashboard
```

## 14. Partner Registration

Partner registration remains a single page.

**Endpoint:**

```
POST /auth/register/partner
```

**Request:**

```json
{
  "email": "contact@partner.org",
  "password": "Password123!",
  "organizationName": "Google Developer Group",
  "partnerType": "COMMUNITY",
  "website": "https://gdg.community.dev",
  "country": "Nigeria",
  "contactFirstName": "Mary",
  "contactLastName": "James",
  "phone": "+234..."
}
```

**Backend Flow:**

```
Validate Request

↓

Ensure Email Is Unique

↓

Hash Password

↓

Create User

↓

accountType = PARTNER

↓

role = PARTNER_OWNER

↓

registrationStatus = COMPLETED

↓

Create Partner Profile

↓

Send Verification Email

↓

Generate Access Token

↓

Generate Refresh Token

↓

Dashboard
```

## 15. Login

**Endpoint:**

```
POST /auth/login
```

**Request:**

```json
{
  "email": "john@example.com",
  "password": "Password123!"
}
```

**Backend Flow:**

```
Validate Credentials

↓

Load User

↓

Check User Status

↓

Generate Access Token

↓

Generate Refresh Token

↓

Return User
```

**Response:**

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "user": {
    "id": "...",
    "email": "john@example.com",
    "accountType": "CLIENT",
    "role": "CLIENT_OWNER"
  }
}
```

## 16. JWT Payload

```json
{
  "sub": "userId",
  "email": "john@example.com",
  "accountType": "CLIENT",
  "role": "CLIENT_OWNER"
}
```

## 17. Authentication API

```
POST /auth/register/talent
POST /auth/register/talent/profile

POST /auth/register/client
POST /auth/register/client/company

POST /auth/register/partner

POST /auth/login
POST /auth/logout

POST /auth/refresh-token

POST /auth/verify-email
POST /auth/resend-verification

POST /auth/forgot-password
POST /auth/reset-password
```

## 18. Profile APIs

### Talent

```
GET    /talent/profile
PATCH  /talent/profile
PATCH  /talent/skills
PATCH  /talent/resume
PATCH  /talent/preferences
PATCH  /talent/avatar
```

### Client

```
GET    /client/profile
PATCH  /client/profile
PATCH  /client/company
PATCH  /client/logo
POST   /client/verification
```

### Partner

```
GET    /partner/profile
PATCH  /partner/profile
PATCH  /partner/logo
POST   /partner/verification
```

## 19. Authorization Flow

```
Incoming Request

↓

JWT Authentication

↓

Validate Token

↓

Load User

↓

Check Status

↓

Check Role

↓

Authorize Request

↓

Controller
```

## 20. Dashboard Routing

After authentication:

```
Account Type = TALENT
        │
        ▼
/dashboard/talent

Account Type = CLIENT
        │
        ▼
/dashboard/client

Account Type = PARTNER
        │
        ▼
/dashboard/partner
```

## 21. Complete Registration Flow

```
                    Register
                        │
             Select Account Type
                        │
      ┌─────────────────┼─────────────────┐
      │                 │                 │
      ▼                 ▼                 ▼

   Talent           Client           Partner

  Personal       Contact Info     Organization
 Information                      Information

      │                 │                 │
      ▼                 ▼                 │

 Professional      Company Info           │
 Information                           Complete

      │                 │
      ▼                 ▼

 Complete        Complete Registration
 Registration

      └──────────────┬──────────────┘
                     ▼
          Send Verification Email
                     ▼
               Generate Tokens
                     ▼
                 Dashboard
```

## 22. Mapping to Existing Codebase

### 22.1 What Changes

| Area | Current State | New State |
|---|---|---|
| `UserRole` enum | `user`, `student`, `employer`, `recruiter`, `admin` | `TALENT`, `CLIENT_OWNER`, `CLIENT_ADMIN`, `CLIENT_RECRUITER`, `PARTNER_OWNER`, `PARTNER_ADMIN`, `PARTNER_MEMBER`, `SUPER_ADMIN`, `SUPPORT`, `MODERATOR` |
| `UserStatus` enum | `active`, `inactive`, `suspended`, `pending_verification`, etc. | `PENDING_VERIFICATION`, `ACTIVE`, `SUSPENDED`, `BLOCKED`, `INVITED` |
| `users` table | `full_name`, `username`, `phone`, `roles`, `provider`, `provider_id`, `avatar_url`, `language` | Add `account_type`, `registration_step`, `registration_status`, `phone_verified`; remove `username`, `provider`, `provider_id`, `language` |
| `RegisterDto` | Single flat DTO | Split into `RegisterTalentDto`, `RegisterClientDto`, `RegisterPartnerDto`, `CompleteTalentProfileDto`, `CompleteClientProfileDto` |
| `RegisterUseCase` | Single use case | Split into `RegisterTalentUseCase`, `CompleteTalentProfileUseCase`, `RegisterClientUseCase`, `CompleteClientProfileUseCase`, `RegisterPartnerUseCase` |
| `AuthController` | Single `POST /auth/register` | Multiple endpoints per account type |
| `LoginUseCase` | Returns user with roles | Returns user with `accountType` and `role` for dashboard routing |
| New tables | None | `talent_profiles`, `client_profiles`, `partner_profiles` |

### 22.2 What Stays the Same

- JWT generation and validation (add `accountType` to payload)
- Session management
- BearerTokenGuard, RolesGuard
- OTP system (email verification)
- Password hashing utilities
- Email sending via Resend
- Event system (auth events)
- Refresh token flow
- Forgot/Reset password flow

### 22.3 Files to Create

**Enums:**
- `src/common/enums/account-type.enum.ts`
- `src/common/enums/registration-status.enum.ts`

**Domain — Profiles:**
- `src/domain/profile/talent-profile.entity.ts`
- `src/domain/profile/client-profile.entity.ts`
- `src/domain/profile/partner-profile.entity.ts`
- `src/domain/profile/talent-profile.interface.ts`
- `src/domain/profile/client-profile.interface.ts`
- `src/domain/profile/partner-profile.interface.ts`
- `src/domain/profile/talent-profile.repository.interface.ts`
- `src/domain/profile/client-profile.repository.interface.ts`
- `src/domain/profile/partner-profile.repository.interface.ts`
- `src/domain/profile/profile.module.ts`

**Domain — Auth Use Cases (new):**
- `src/domain/auth/use-cases/register-talent.usecase.ts`
- `src/domain/auth/use-cases/complete-talent-profile.usecase.ts`
- `src/domain/auth/use-cases/register-client.usecase.ts`
- `src/domain/auth/use-cases/complete-client-profile.usecase.ts`
- `src/domain/auth/use-cases/register-partner.usecase.ts`

**Infrastructure — Database:**
- `src/infrastructure/database/profile/talent-profile.entity.ts`
- `src/infrastructure/database/profile/client-profile.entity.ts`
- `src/infrastructure/database/profile/partner-profile.entity.ts`
- `src/infrastructure/database/profile/talent-profile.repository.ts`
- `src/infrastructure/database/profile/client-profile.repository.ts`
- `src/infrastructure/database/profile/partner-profile.repository.ts`

**Presentation — Auth DTOs:**
- `src/presentation/auth/dto/register-talent.dto.ts`
- `src/presentation/auth/dto/register-client.dto.ts`
- `src/presentation/auth/dto/register-partner.dto.ts`
- `src/presentation/auth/dto/complete-talent-profile.dto.ts`
- `src/presentation/auth/dto/complete-client-profile.dto.ts`

**Presentation — Profile Controllers:**
- `src/presentation/profile/talent-profile.controller.ts`
- `src/presentation/profile/client-profile.controller.ts`
- `src/presentation/profile/partner-profile.controller.ts`
- `src/presentation/profile/profile.module.ts`

### 22.4 Files to Modify

- `src/common/enums/role.enum.ts` — Replace UserRole enum values
- `src/common/enums/user-status.enum.ts` — Replace UserStatus enum values
- `src/common/enums/collection.enum.ts` — Add profile table names
- `src/common/enums/index.ts` — Export new enums
- `src/domain/user/entities/user.entity.ts` — Add `account_type`, `registration_step`, `registration_status`, `phone_verified`
- `src/domain/user/interface/user.interface.ts` — Update UserProps, UserResponse, CreateUserInput
- `src/infrastructure/database/user/user.entity.ts` — Add new columns
- `src/infrastructure/database/user/user.repository.ts` — Update mapping
- `src/infrastructure/database/database.module.ts` — Register new entities and repositories
- `src/domain/auth/use-cases/register.usecase.ts` — Replace or remove
- `src/domain/auth/use-cases/login.usecase.ts` — Return `accountType` in response
- `src/domain/auth/auth.module.ts` — Register new use cases
- `src/domain/domain.module.ts` — Import profile module
- `src/presentation/auth/auth.controller.ts` — Add new registration endpoints
- `src/presentation/auth/dto/index.ts` — Export new DTOs
- `src/presentation/presentation.module.ts` — Register new controllers
- `src/infrastructure/auth/types/jwt-payload.interface.ts` — Add `accountType`
- `src/infrastructure/auth/jwt/jwt-generation.service.ts` — Include `accountType` in tokens
- `src/infrastructure/auth/guards/roles.guard.ts` — Update role checks
