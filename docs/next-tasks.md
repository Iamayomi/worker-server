# Next Tasks

## Migration Needed

These changes add/modify database columns and require `pnpm db:generate` + `pnpm db:migrate`:

| Change | What |
|--------|------|
| `users.temp_password` column | New boolean field for team onboarding |
| Job recommendations query | `findPublishedBySkills()` uses `createQueryBuilder` (no schema change) |
| Jobs, Applications, Audit Logs tables | New tables from phases D, E, C |
| Referrals table | New table for partner referral tracking |

## Implementation Needed

| Task | Area | What |
|------|------|------|
| Logo upload UI | Profiles | Backend covered via upload module — frontend wiring needed |

---

### Conventions (always follow)

- **Interfaces**: `*Props` (snake_case persistence) + `*Data` (camelCase API) in `interface/*.interface.ts`. No `CreateInput`/`UpdateInput`
- **Entity**: private constructor, `create()`, `fromPersistence()`, `update(patch)`, `snapshot()`, `toJSON()`
- **Repository**: extend `TypeOrmBaseRepository<T>`. No domain repo interfaces. Create via `this.create(entityData)` (inherited, takes `DeepPartial<T>`). Update via `save(props)` → `this.update(id, partial)`. `findByIdDomain()` → `this.findById()` + `toDomain()`. `toDomain(entity)` → `Entity.fromPersistence()`
- **Use case**: `*.usecase.ts`, class suffix `Usecase`. `execute(data, payload?): Promise<IApiResponse<XxxData>>`. `try/catch` + `this.logger.error()` on exceptions
- **DTOs**: `PascalCase` with `Dto` suffix. `class-validator` + `@ApiProperty`
- **Controller**: class-level `@UseGuards(BearerTokenGuard)`. `@Public()` for public endpoints. `@HttpUser()` for user context. `@HttpCode()`. `@ApiBody()`, `@ApiResponse()`. DTOs for body validation
- **Migration**: SQL files in `migrations/`. Table names from `Collections` enum
