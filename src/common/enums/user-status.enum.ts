export enum UserStatus {
  PENDING_VERIFICATION = "PENDING_VERIFICATION",
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  BLOCKED = "BLOCKED",
  INVITED = "INVITED",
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
