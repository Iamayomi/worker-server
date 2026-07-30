import { Injectable } from "@nestjs/common";
import { UserRole } from "@/common";

@Injectable()
export class JobPolicy {
  canCreate(roles: UserRole[]): boolean {
    return roles.some(r =>
      [
        UserRole.CLIENT_OWNER,
        UserRole.CLIENT_ADMIN,
        UserRole.CLIENT_RECRUITER,
      ].includes(r),
    );
  }

  canManage(roles: UserRole[], ownerId: string, userId: string): boolean {
    if (ownerId === userId) return true;
    return roles.some(r =>
      [UserRole.CLIENT_OWNER, UserRole.CLIENT_ADMIN].includes(r),
    );
  }
}
