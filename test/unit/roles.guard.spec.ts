import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { ROLES_KEY, UserRole } from "@/common";
import {
  RolesGuard,
  ROLE_INTENDS,
} from "@/infrastructure/auth/guards/roles.guard";

function subjectOf(user: { roles?: string[] }, requiredRoles?: string[]) {
  const reflector = {
    get: jest.fn((key: string) =>
      key === ROLES_KEY ? requiredRoles : undefined,
    ),
  };
  const guard = new RolesGuard(reflector as any);
  const ctx = {
    getHandler: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as any;
  return { guard, ctx };
}

describe("RolesGuard", () => {
  it("allows when no @Roles metadata is present", () => {
    const { guard, ctx } = subjectOf({ roles: [UserRole.USER] }, undefined);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("throws Unauthorized when roles are required but no user is present", () => {
    const { guard, ctx } = subjectOf(undefined, [UserRole.ADMIN]);
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it("allows a direct role match", () => {
    const { guard, ctx } = subjectOf(
      { roles: [UserRole.USER, UserRole.ADMIN] },
      [UserRole.ADMIN, UserRole.SUPER_ADMIN],
    );
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("lets a SUPER_ADMIN satisfy admin-family and client/talent checks", () => {
    const superAdmin = { roles: [UserRole.USER, UserRole.SUPER_ADMIN] };
    for (const required of [
      UserRole.ADMIN,
      UserRole.SUPPORT,
      UserRole.MODERATOR,
      UserRole.CLIENT_OWNER,
      UserRole.CLIENT_ADMIN,
      UserRole.CLIENT_RECRUITER,
      UserRole.TALENT,
      UserRole.USER,
    ]) {
      const { guard, ctx } = subjectOf(superAdmin, [required]);
      expect(guard.canActivate(ctx)).toBe(true);
    }
  });

  it("lets an ADMIN satisfy support/moderator checks", () => {
    const admin = { roles: [UserRole.USER, UserRole.ADMIN] };
    for (const required of [UserRole.SUPPORT, UserRole.MODERATOR]) {
      const { guard, ctx } = subjectOf(admin, [required]);
      expect(guard.canActivate(ctx)).toBe(true);
    }
  });

  it("lets a CLIENT_OWNER satisfy client-admin/recruiter checks but not talent", () => {
    const owner = { roles: [UserRole.USER, UserRole.CLIENT_OWNER] };
    const allowed = subjectOf(owner, [UserRole.CLIENT_ADMIN]);
    expect(allowed.guard.canActivate(allowed.ctx)).toBe(true);

    const denied = subjectOf(owner, [UserRole.TALENT]);
    expect(() => denied.guard.canActivate(denied.ctx)).toThrow(
      ForbiddenException,
    );
  });

  it("does not let a TALENT satisfy admin checks", () => {
    const talent = { roles: [UserRole.USER, UserRole.TALENT] };
    const { guard, ctx } = subjectOf(talent, [UserRole.ADMIN]);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("throws Forbidden when the user role is insufficient", () => {
    const { guard, ctx } = subjectOf({ roles: [UserRole.USER] }, [
      UserRole.SUPER_ADMIN,
    ]);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("defines ROLE_INTENDS covering every UserRole", () => {
    for (const role of Object.values(UserRole)) {
      expect(Array.isArray(ROLE_INTENDS[role])).toBe(true);
      expect(ROLE_INTENDS[role]).toContain(role);
    }
  });
});
