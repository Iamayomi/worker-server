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

- **All entities extend `BaseEntity`** — no entity re-declares `id`, `created_at`, `updated_at`, `deleted_at`, or `version` (no `PrimaryGeneratedColumn`/`CreateDateColumn`/`UpdateDateColumn`/`DeleteDateColumn` in entity files).
- `BaseEntity` provides `id` (UUID PK), `created_at`, `updated_at`, `deleted_at`. It has **no `@VersionColumn`** — optimistic locking is intentionally not used (`repository.update()` bypasses version checks, so a `version` column would be dead weight).
- **Column names are always snake_case**, including FK columns, join columns, and index properties (`user_id`, `created_at`, `expires_at`). Presentation/DTO layers still expose camelCase via repo aliasing (`.addSelect("n.created_at", "createdAt")`).
- Add `@Index` decorators for frequently queried columns.
- Use `@Unique` for unique constraints.
- Enum columns typed with custom enums, not `string`.

## DB design decisions

- **Relations are unidirectional `@ManyToOne`** (owning side + `@JoinColumn`) only. No inverse `@OneToMany`/`@OneToOne`/`@ManyToMany` sides unless a use case requires loading children from the parent — keep relations where they're actually queried.
- **No entity lifecycle listeners** (`@BeforeInsert`/`@BeforeUpdate`). Timestamps come from `BaseEntity` columns; normalization (hashing, code/slug generation) lives in use cases, keeping entities as plain persistence models.
- **No TypeORM subscribers** (`EntitySubscriberInterface`). Post-write side effects (email, in-app notifications) go through the event-bus (`EventBus` + BullMQ), not DB subscribers.
- Schema changes go in SQL migrations (`migrations/`, `pnpm migration:run`); the physical schema is migration-driven, not `synchronize`-driven.

## DB/migrations

- Migrations: SQL files in `migrations/`.
- `pnpm migration:run` to apply.
- Table names from `Collections` enum.

## Current state (July 2026)

### Worker Server API: current module state
> Note: the modules listed below are **still present and live on disk** (wired into
> `src/domain/domain.module.ts` and registered as providers in their own
> `*.module.ts`). A prior plan to strip the API down to **auth, user, otp, upload**
> was **not applied** — those modules were NOT removed. Treat this doc as the
> source of truth over any stale "cleanup happened" notes elsewhere.

Domain modules (`src/domain/`):
- analytics, applications, auth, billing, chat, client-profile, content, follows,
  google-calendar, google-gmail, health, interview, job-alerts, job-risk, jobs,
  metrics, notifications, otp, referral, safety, saved-jobs, talent-cert,
  talent-education, talent-experience, talent-profile, upload, user

Focused working set (most actively maintained):
- **auth** use cases: login, refresh-token, logout, forgot-password, reset-password,
  verify-email, google-auth, accept-invite, resend-verification
- **user** use cases: get-user, get-current-user, get-user-by-email, suspend-user,
  activate-user, list-invitees, get-admin-dashboard, invite-team-member, invite-user,
  delete-account
- **billing** (Flutterwave subscriptions): init-checkout, cancel-subscription,
  get-subscription, list-invoices, activate-trial, handle-subscription-webhook

Performance-sensitive hot paths (billing, chat send/search, interview scheduling,
saved-jobs list, admin dashboard) use batched `IN(...)`/`COUNT` queries rather than
per-row JS filtering or N+1 lookups.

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
