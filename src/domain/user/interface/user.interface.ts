import { UserStatus, UserRole, AccountType, RegistrationStatus } from "@/common";
import { IApiResponse } from "@/common/interface/response.interface";

// ============================================
// ENTITIES
// ============================================

export interface UserProps {
  id?: string;
  email: string;
  password_hash?: string;
  account_type: AccountType;
  roles: UserRole[];
  registration_step: number;
  registration_status: RegistrationStatus;
  email_verified: boolean;
  phone_verified: boolean;
  status: UserStatus;
  invited_by?: string;
  invited_at?: Date;
  last_login_at?: Date;
  total_invited: number;
  created_at: Date;
  updated_at: Date;
}

export type UpdateUserData = Partial<
  Pick<
    UserProps,
    | "email"
    | "password_hash"
    | "account_type"
    | "roles"
    | "registration_step"
    | "registration_status"
    | "email_verified"
    | "phone_verified"
    | "status"
    | "invited_by"
    | "invited_at"
    | "last_login_at"
  >
>;

export interface UserData {
  id: string;
  email: string;
  accountType: AccountType;
  roles: UserRole[];
  registrationStep: number;
  registrationStatus: RegistrationStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  status: UserStatus;
  invitedBy?: string;
  invitedAt?: Date;
  lastLoginAt?: Date;
  totalInvited: number;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// USE CASE RESPONSES
// ============================================

export interface GetUserResponseData {
  user: UserData;
}

export type GetUserResponse = IApiResponse<GetUserResponseData>;

export interface GetCurrentUserResponseData {
  user: UserData;
}

export type GetCurrentUserResponse = IApiResponse<GetCurrentUserResponseData>;

export interface GetUserByEmailResponseData {
  user: UserData;
}

export type GetUserByEmailResponse = IApiResponse<GetUserByEmailResponseData>;

export interface UserListItem {
  id: string;
  email: string;
  status: string;
  roles: string[];
  email_verified: boolean;
  created_at: Date;
}

export interface GetAllUsersResponseData {
  users: UserListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export type GetAllUsersResponse = IApiResponse<GetAllUsersResponseData>;

export interface UpdateUserResponseData {
  user: UserData;
}

export type UpdateUserResponse = IApiResponse<UpdateUserResponseData>;

export interface SuspendUserResponseData {
  user: UserData;
}

export type SuspendUserResponse = IApiResponse<SuspendUserResponseData>;

export interface ActivateUserResponseData {
  user: UserData;
}

export type ActivateUserResponse = IApiResponse<ActivateUserResponseData>;

export interface UploadAvatarResponseData {
  jobId: string;
  message: string;
}

export type UploadAvatarResponse = IApiResponse<UploadAvatarResponseData>;

export interface ListInviteesResponseData {
  invitees: UserData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export type ListInviteesResponse = IApiResponse<ListInviteesResponseData>;
