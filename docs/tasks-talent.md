# Talent Feature Implementation Tasks

## Current State

### What Exists

| File | Status |
|------|--------|
| `src/domain/talent/interface/talent-profile.interface.ts` | ✅ Has `TalentProfileProps`, `TalentProfileData` |
| `src/domain/talent/entities/talent-profile.entity.ts` | ✅ Entity with `create()`, `fromPersistence()`, `snapshot()`, `toJSON()`, `update()` |
| `src/domain/talent/talent-profile.module.ts` | ✅ Module |
| `src/domain/talent/policies/talent-profile.policy.ts` | ✅ Policy |
| `src/domain/talent/use-cases/get-talent-profile.usecase.ts` | ✅ |
| `src/domain/talent/use-cases/update-talent-profile.usecase.ts` | ✅ |
| `src/domain/talent/use-cases/get-public-talent-profile.usecase.ts` | ✅ |
| `src/domain/talent/use-cases/get-talent-dashboard.usecase.ts` | ✅ |
| `src/infrastructure/database/talent/talent-profile.entity.ts` | ✅ TypeORM entity |
| `src/infrastructure/database/talent/talent-profile.repository.ts` | ✅ Repository |
| `src/presentation/talent/talent-profile.controller.ts` | ✅ Controller |
| `src/presentation/talent/dto/talent-profile.dto.ts` | ✅ DTO |

### Profile Fields

| Field | Present? |
|-------|----------|
| `first_name`, `last_name` | ✅ |
| `country`, `phone` | ✅ |
| `professional_title`, `bio` | ✅ |
| `years_of_experience` | ✅ |
| `employment_type`, `work_preference` | ✅ |
| `skills` (JSONB) | ✅ |
| `resume_url`, `portfolio_url` | ✅ |
| `linkedin_url`, `avatar_url` | ✅ |
| **`github_url`** | ❌ Missing |
| **`languages`** (JSONB) | ❌ Missing |
| **`availability_status`** | ❌ Missing |

### Missing Sub-Entities

| Entity | Status |
|--------|--------|
| Work Experience | ❌ Not created |
| Education | ❌ Not created |
| Certification | ❌ Not created |

### Uploads (handled by Upload module)

| Feature | Handler |
|---------|---------|
| Upload resume | ✅ `UploadController` |
| Upload portfolio | ✅ `UploadController` |
| Update avatar | ✅ `UploadController` |

### Not Yet Scoped

- Skill assessment
- Identity verification (Verification module)

---

## Phase T1: Profile Extension

### Task T1.1 — Add fields to `TalentProfileProps`

**File:** `src/domain/talent/interface/talent-profile.interface.ts`

Add to `TalentProfileProps`:
```typescript
github_url?: string;
languages?: string[];
availability_status?: string;
```

Add to `TalentProfileData`:
```typescript
githubUrl?: string;
languages?: string[];
availabilityStatus?: string;
```

### Task T1.2 — Update domain entity

**File:** `src/domain/talent/entities/talent-profile.entity.ts`

- Add `github_url`, `languages`, `availability_status` to `toJSON()` output
- No changes needed to `create()` (all optional)

### Task T1.3 — Update TypeORM entity

**File:** `src/infrastructure/database/talent/talent-profile.entity.ts`

Add columns:
```typescript
@Column({ type: "varchar", length: 255, nullable: true })
github_url: string;

@Column({ type: "jsonb", nullable: true })
languages: string[];

@Column({ type: "varchar", length: 20, nullable: true })
availability_status: string;
```

### Task T1.4 — Update repository

**File:** `src/infrastructure/database/talent/talent-profile.repository.ts`

- Add mapping in `toDomain()` for new columns
- Add mapping in `save()` for new columns

### Task T1.5 — Update DTO

**File:** `src/presentation/talent/dto/talent-profile.dto.ts`

Add:
```typescript
@ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) githubUrl?: string;
@ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) languages?: string[];
@ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) availabilityStatus?: string;
```

### Task T1.6 — Update use case

**File:** `src/domain/talent/use-cases/update-talent-profile.usecase.ts`

Add mapping for `githubUrl`, `languages`, `availabilityStatus` in the patch builder.

**Files modified:** 5

---

## Phase T2: Work Experience

### Task T2.1 — Create `WorkExperienceProps` + `WorkExperienceData`

**Create** `src/domain/talent/interface/work-experience.interface.ts`:

```typescript
export interface WorkExperienceProps {
  id?: string;
  talent_profile_id: string;
  company_name: string;
  role: string;
  description?: string;
  start_date: Date;
  end_date?: Date;
  is_current: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface WorkExperienceData {
  id: string;
  talentProfileId: string;
  companyName: string;
  role: string;
  description?: string;
  startDate: Date;
  endDate?: Date;
  isCurrent: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### Task T2.2 — Create `WorkExperience` domain entity

**Create** `src/domain/talent/entities/work-experience.entity.ts`:

Follow the same pattern:
- Private constructor
- `create(props: Omit<WorkExperienceProps, "id" | "created_at" | "updated_at">)`
- `fromPersistence(props)`
- `update(patch: Partial<WorkExperienceProps>)`
- `snapshot()`
- `toJSON()`

### Task T2.3 — Create TypeORM entity

**Create** `src/infrastructure/database/talent/work-experience.entity.ts`:

```typescript
@Entity("work_experiences")
export class WorkExperienceEntity extends BaseEntity {
  @Index()
  @Column({ type: "uuid" })
  talent_profile_id: string;

  @Column({ type: "varchar", length: 255 })
  company_name: string;

  @Column({ type: "varchar", length: 255 })
  role: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "date" })
  start_date: Date;

  @Column({ type: "date", nullable: true })
  end_date: Date;

  @Column({ type: "boolean", default: false })
  is_current: boolean;
}
```

### Task T2.4 — Create repository

**Create** `src/infrastructure/database/talent/work-experience.repository.ts`:

```typescript
@Injectable()
export class WorkExperienceRepository extends TypeOrmBaseRepository<WorkExperienceEntity> {
  constructor(
    @InjectRepository(WorkExperienceEntity)
    private readonly repo: Repository<WorkExperienceEntity>,
  ) { super(repo); }

  async findByTalentProfileId(profileId: string): Promise<WorkExperienceEntity[]> {
    return this.repo.find({
      where: { talent_profile_id: profileId },
      order: { start_date: "DESC" },
    });
  }

  async findByIdDomain(id: string): Promise<WorkExperience | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  toDomain(entity: WorkExperienceEntity): WorkExperience {
    return WorkExperience.fromPersistence({ ... });
  }
}
```

### Task T2.5 — Create use cases

**Create** 4 use cases in `src/domain/talent/use-cases/`:

1. **`add-work-experience.usecase.ts`** — Load profile by userId, verify ownership, create entity, save, return data
2. **`update-work-experience.usecase.ts`** — Load experience by id, verify ownership via profile, `entity.update(patch)`, save
3. **`remove-work-experience.usecase.ts`** — Load experience by id, verify ownership, `this.repo.delete(id)`
4. **`list-work-experiences.usecase.ts`** — Load profile by userId, `findByTalentProfileId`, map to data

### Task T2.6 — Create DTOs

**Create** `src/presentation/talent/dto/work-experience.dto.ts`:

```typescript
export class CreateWorkExperienceDto {
  @ApiProperty() @IsString() @MaxLength(255) companyName: string;
  @ApiProperty() @IsString() @MaxLength(255) role: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty() @IsDateString() startDate: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endDate?: string;
  @ApiProperty() @IsBoolean() isCurrent: boolean;
}

export class UpdateWorkExperienceDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) companyName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) role?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isCurrent?: boolean;
}
```

### Task T2.7 — Register in DatabaseModule

**File:** `src/infrastructure/database/database.module.ts`

- Import `WorkExperienceEntity`
- Add to `TypeOrmModule.forFeature([...])`
- Import `WorkExperienceRepository`
- Create `WORK_EXPERIENCE_REPOSITORY` token
- Add provider and export

### Task T2.8 — Register in TalentProfileModule

**File:** `src/domain/talent/talent-profile.module.ts`

- Import and add use cases to `providers` / `exports`
- Import and add `WorkExperienceRepository` with DI token

### Task T2.9 — Add controller endpoints

**File:** `src/presentation/talent/talent-profile.controller.ts`

```typescript
@Get("experiences")
@HttpCode(HttpStatus.OK)
@ApiOperation({ summary: "List work experiences" })
async listExperiences(@HttpUser() user: UserContext)

@Post("experiences")
@HttpCode(HttpStatus.CREATED)
@ApiOperation({ summary: "Add work experience" })
@ApiBody({ type: CreateWorkExperienceDto })
async addExperience(@HttpUser() user: UserContext, @Body() dto: CreateWorkExperienceDto)

@Patch("experiences/:id")
@HttpCode(HttpStatus.OK)
@ApiOperation({ summary: "Update work experience" })
@ApiBody({ type: UpdateWorkExperienceDto })
async updateExperience(@Param("id") id: string, @HttpUser() user: UserContext, @Body() dto: UpdateWorkExperienceDto)

@Delete("experiences/:id")
@HttpCode(HttpStatus.OK)
@ApiOperation({ summary: "Remove work experience" })
async removeExperience(@Param("id") id: string, @HttpUser() user: UserContext)
```

### Task T2.10 — Add migration

**Create** `migrations/003_create_work_experiences_table.sql`:

```sql
CREATE TABLE work_experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_profile_id UUID NOT NULL REFERENCES talent_profiles(id) ON DELETE CASCADE,
  company_name VARCHAR(255) NOT NULL,
  role VARCHAR(255) NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,
  version INTEGER DEFAULT 1
);

CREATE INDEX idx_work_experiences_profile ON work_experiences(talent_profile_id);
```

**Files created:** 7
**Files modified:** 4

---

## Phase T3: Education

Follow the exact same pattern as Phase T2.

### Task T3.1 — Create interface

**Create** `src/domain/talent/interface/education.interface.ts`:

`EducationProps`: `id`, `talent_profile_id`, `institution`, `degree`, `field_of_study`, `start_date`, `end_date?`, `is_current`, `grade?`, `description?`, `created_at`, `updated_at`

`EducationData`: camelCase equivalents.

### Task T3.2 — Create domain entity

**Create** `src/domain/talent/entities/education.entity.ts`

### Task T3.3 — Create TypeORM entity

**Create** `src/infrastructure/database/talent/education.entity.ts`

Table: `education`

### Task T3.4 — Create repository

**Create** `src/infrastructure/database/talent/education.repository.ts`

### Task T3.5 — Create use cases

Add, update, remove, list — same pattern.

### Task T3.6 — Create DTOs

**Create** `src/presentation/talent/dto/education.dto.ts`

### Task T3.7 — Register in DatabaseModule

### Task T3.8 — Register in TalentProfileModule

### Task T3.9 — Add controller endpoints

`GET /talent/education`, `POST /talent/education`, `PATCH /talent/education/:id`, `DELETE /talent/education/:id`

### Task T3.10 — Add migration

**Create** `migrations/004_create_education_table.sql`

**Files created:** 7
**Files modified:** 4

---

## Phase T4: Certification

Follow the same pattern as Phase T2.

### Task T4.1 — Create interface

**Create** `src/domain/talent/interface/certification.interface.ts`:

`CertificationProps`: `id`, `talent_profile_id`, `name`, `issuer`, `issue_date`, `expiry_date?`, `credential_url?`, `credential_id?`, `description?`, `created_at`, `updated_at`

### Task T4.2 — Create domain entity

### Task T4.3 — Create TypeORM entity

Table: `certifications`

### Task T4.4 — Create repository

### Task T4.5 — Create use cases

Add, update, remove, list.

### Task T4.6 — Create DTOs

### Task T4.7 — Register in DatabaseModule

### Task T4.8 — Register in TalentProfileModule

### Task T4.9 — Add controller endpoints

`GET /talent/certifications`, `POST /talent/certifications`, `PATCH /talent/certifications/:id`, `DELETE /talent/certifications/:id`

### Task T4.10 — Add migration

**Create** `migrations/005_create_certifications_table.sql`

**Files created:** 7
**Files modified:** 4

---

## Implementation Order

| Phase | Est. Changes | Depends On |
|---|---|---|
| T1. Profile Extension | 5 modified | None |
| T2. Work Experience | 7 created, 4 modified | T1 |
| T3. Education | 7 created, 4 modified | T1 |
| T4. Certifications | 7 created, 4 modified | T1 |

**Total:** ~21 files created, ~17 files modified
