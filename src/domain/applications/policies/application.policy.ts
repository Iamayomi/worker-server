import { Injectable } from "@nestjs/common";
import { UserRole, ApplicationStatus } from "@/common";

@Injectable()
export class ApplicationPolicy {
  canUpdateStatus(
    currentRole: UserRole[],
    ownerId: string,
    userId: string,
  ): boolean {
    if (ownerId === userId) return true;
    return currentRole.some(r =>
      [UserRole.CLIENT_OWNER, UserRole.CLIENT_ADMIN].includes(r),
    );
  }

  isValidTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
    const transitions: Record<ApplicationStatus, ApplicationStatus[]> = {
      [ApplicationStatus.PENDING]: [
        ApplicationStatus.REVIEWING,
        ApplicationStatus.REJECTED,
      ],
      [ApplicationStatus.REVIEWING]: [
        ApplicationStatus.SHORTLISTED,
        ApplicationStatus.REJECTED,
      ],
      [ApplicationStatus.SHORTLISTED]: [
        ApplicationStatus.INTERVIEWING,
        ApplicationStatus.REJECTED,
      ],
      [ApplicationStatus.INTERVIEWING]: [
        ApplicationStatus.OFFERED,
        ApplicationStatus.REJECTED,
      ],
      [ApplicationStatus.OFFERED]: [
        ApplicationStatus.HIRED,
        ApplicationStatus.REJECTED,
      ],
      [ApplicationStatus.HIRED]: [],
      [ApplicationStatus.REJECTED]: [],
      [ApplicationStatus.WITHDRAWN]: [],
    };
    return transitions[from]?.includes(to) ?? false;
  }
}
