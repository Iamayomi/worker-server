# MVP Launch Checklist

## What's Built (Working)

### Auth (`/auth`)
- Register (talent, client, partner), Login, Google OAuth
- Email verification (OTP), Forgot/reset password, Refresh token
- Complete talent/client profile

### Talent (`/talent`)
- Get/update profile, public profile, dashboard
- Education, certifications, work experience (full CRUD)
- Resumes (upload, delete, list, set primary)

### Client (`/client`)
- Get/update profile, dashboard
- Jobs (create, update, delete, list, get, recommend)

### Applications (`/applications`)
- Apply, list, get, update status (with state machine + offer notification), withdraw

### Community (`/communities`)
- Create/update/delete community, list, get, join, leave
- Posts (create, delete, list), Comments (create, delete, list)
- Feed

### Chat
- Conversations (create, list), Messages (send, get paginated, mark as read)
- Participants

### Admin (`/admin`)
- List users, get by email, suspend/activate, dashboard
- Audit log query, invitees, resumes (list/upload/delete)

### Other
- Upload (avatar/docs), Notifications (list/mark read), Sessions
- Rate limiting (ThrottlerModule + RoleBasedThrottlerGuard)
- Audit logging (decorator-based)
- Resend email, Cloudinary upload, ClamAV scanning

---

## Launch Blockers (Must Fix Before Deploy)

### 1. Health check (`GET /api/v1/health`)
**Missing.** No controller, no endpoint. The bootstrap logs "Health checks enabled" but no route is registered.

### 2. Community auth guards
**Broken.** `@UseGuards(BearerTokenGuard)` and `@ApiBearerAuth()` are **commented out** on both `post.controller.ts` and `comment.controller.ts`. Mutations inject `@HttpUser()` but no guard provides it → runtime crash on create/delete post/comment.

Files: `src/presentation/community/controllers/post.controller.ts:36-37`, `comment.controller.ts:36-37`

### 3. Update post / update comment
**Missing.** No use cases, no controller endpoints. Only create and delete exist.

### 4. Database migrations
**Gaps.** `migrations/` has files 001-003, 006-010 — **004 and 005 are missing**. Verify all required tables exist in prod (community, chat, notifications, partner, device-tokens, referrals). Run `pnpm migration:run` on a fresh DB and check for errors.

### 5. Super admin seed script
**Missing.** No way to bootstrap the first admin user. Create `scripts/seed-super-admin.ts` that reads `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` from env and creates the user on first start.

### 6. Uncommitted changes
**207 modified files.** The working tree is dirty. Audit, commit, or resolve before deploy.

### 7. GDPR account deletion
**Missing.** No delete-account endpoint for any account type. Required for compliance.

---

## Nice-to-Have (Launch + 1 Week)

- [ ] Unit tests for core use cases (auth, jobs, applications)
- [ ] E2E test for critical user flows (register → login → create job → apply → update status)
- [ ] Swagger docs audit — verify all endpoints are documented and accurate
- [ ] `.env.example` already documented. Just verify all vars are set in prod.

---

## Quick Fixes (Day Of Launch)

| Fix | File(s) | Change |
|-----|---------|--------|
| Uncomment auth guards | `post.controller.ts:36-37`, `comment.controller.ts:36-37` | Remove `//` from `@UseGuards` + `@ApiBearerAuth()` |
| Add `@Public()` to list/get endpoints | Same files | Mark read-only endpoints as public so unauthenticated users can view posts/comments |

---

## Runbook

```bash
# 1. Build
pnpm build

# 2. Run migrations
pnpm migration:run

# 3. Seed admin
pnpm seed:super-admin

# 4. Start
NODE_ENV=production pnpm start:prod

# 5. Verify health
curl http://localhost:3000/api/v1/health
```
