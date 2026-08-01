# Project Conventions

## Naming

- **Interface prefixes**: `I` for interfaces (`IApiResponse`, `IErrorDetails`).
- **Acronyms in names**: Only first letter capitalized (`IApiResponse`, not `IAPIResponse`).
- **Enum files**: `PascalCase`, singular (`EmploymentType`, `WorkPreference`, `PartnerType`, `VerificationStatus`).
- **DTOs**: PascalCase with `Dto` suffix (`RegisterTalentDto`).
- **Entity files**: `*.entity.ts`, suffix `Entity`.
- **Repository files**: `*.repository.ts`, suffix `Repository`.
- **Use case files**: `*.usecase.ts`, suffix `Usecase` in class.

## Execute method params

Standard `execute` signature for auth use cases:

```ts
async execute(data: SomeDto, payload?: AuthMetadata): Promise<SomeResponse>
```

- `data` — the use case DTO / input
- `payload` — optional request metadata (ip_address, device_info)

Use cases without metadata just take `data`.

## Responses

- `IApiResponse<T>` is the generic envelope; `ISuccessResponse<T>` and `IErrorResponse` are the discriminated variants.
- `ResponseBuilder.success(data, message?)` and `ResponseBuilder.error(...)` are the factory helpers.
- Response data interfaces are defined in each module's `interface/*.interface.ts` using `*Data` naming (`LoginData`, `SendMessageData`), not `*ResponseData`.
- No `*Response` type aliases — use `Promise<IApiResponse<XxxData>>` directly in the use case execute return type.
- `Response` interfaces and type aliases use `*Data` naming (`LoginData`, `RegisterTalentData`), not `*ResponseData`.

## Repository pattern

- No domain repository interfaces. Repos extend `TypeOrmBaseRepository<T>` directly.
- Create records via base class `create(entityData)` + `toDomain()`.
- Profile repos use `findByUserId(userId)` for lookup.

## Architecture

- **Domain** (`src/domain/`): use cases, entities, interfaces.
- **Infrastructure** (`src/infrastructure/database/`): TypeORM entities, repositories.
- Profile folders split by account type: `talent-profile/`, `client-profile/`, `partner-profile/` (both domain and infra).

## Entities

- `BaseEntity` provides `id` (UUID PK), `created_at`, `updated_at`, `deleted_at`, `version`.
- Add `@Index` decorators for frequently queried columns.
- Use `@Unique` for unique constraints.
- Enum columns typed with custom enums, not `string`.

## DB/migrations

- Migrations: SQL files in `migrations/`.
- `pnpm migration:run` to apply.
- Table names from `Collections` enum.

## Current state (July 2026)

### Worker Server API cleanup
Worker Server API `src/` now only keeps **auth, user, otp, upload** domain modules. Removed modules:
- applications, audit, chat, client, community, jobs, partner, talent, talent-cert, talent-edu, talent-experience, talent-resume

Corresponding presentation controllers/DTOs cleaned up (auth controller no longer references removed use cases).

Domain auth module use cases kept: login, refresh-token, logout, forgot-password, reset-password, verify-email, google-auth, accept-invite, resend-verification
User module use cases kept: get-user, get-current-user, get-user-by-email, suspend-user, activate-user, list-invitees, get-admin-dashboard, invite-team-member, invite-user, delete-account

### Worker web stripped
Worker web stripped to only the landing page:
- `app/(landing)/page.tsx` + `header.tsx`
- Deleted: `app/(dashboard)/`, `app/(auth)/`, `lib/{api,auth,constants,hooks,schemas,types,animation}`, `components/{shared,providers,common}`, most `components/ui/`, `middleware.ts`, `docs/`
- Root `app/layout.tsx` simplified (no AuthProvider/QueryProvider)
- Landing page features: hero section with images, features section, jobs/talent sections, CTA, Apple-style dropdown header
- Only shadcn component kept: `button.tsx`
- Shared component kept: `components/layout/footer.tsx`

### Build
Both `worker_server` (API) and `worker-web` (frontend) TypeScript builds pass clean.
