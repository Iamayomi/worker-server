export enum UserStatus {
  PENDING_VERIFICATION = "pending_verification",
  ACTIVE = "active",
  SUSPENDED = "suspended",
  BLOCKED = "blocked",
  INVITED = "invited",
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
