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
  return status === UserStatus.ACTIVE || status === UserStatus.INVITED;
};

export const isAccountVerified = (user: {
  status: UserStatus;
  email_verified?: boolean;
}): boolean => {
  return user.status === UserStatus.INVITED || user.email_verified === true;
};
