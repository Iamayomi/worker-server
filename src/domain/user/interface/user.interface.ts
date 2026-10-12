import {
  UserStatus,
  UserRole,
  AccountType,
  VerificationStatus,
} from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface UserProps {
  id?: string;
  email: string;
  password_hash?: string;
  account_type: AccountType;
  roles: UserRole[];
  email_verified: boolean;
  phone_verified: boolean;
  status: UserStatus;
  temp_password: boolean;
  terms_accepted?: boolean;
  invited_by?: string;
  invited_at?: Date;
  last_login_at?: Date;
  referral_code?: string;
  analytics_email_opt_in?: boolean;
  avatar_url?: string;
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
    | "email_verified"
    | "phone_verified"
    | "status"
    | "temp_password"
    | "invited_by"
    | "invited_at"
    | "last_login_at"
    | "referral_code"
    | "avatar_url"
  >
>;

export interface UserData {
  id: string;
  email: string;
  accountType: AccountType;
  roles: UserRole[];
  emailVerified: boolean;
  phoneVerified: boolean;
  status: UserStatus;
  hasPassword: boolean;
  tempPassword: boolean;
  termsAccepted: boolean;
  invitedBy?: string;
  invitedAt?: Date;
  lastLoginAt?: Date;
  referralCode?: string;
  analyticsEmailOptIn: boolean;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserListItem {
  id: string;
  email: string;
  status: string;
  roles: string[];
  email_verified: boolean;
  verification_status?: VerificationStatus | null;
  deleted_at?: Date | null;
  created_at: Date;
}

// ============================================
// USE CASE RESPONSE DATA
// ============================================

export interface GetUserData {
  user: UserData;
}

export interface GetCurrentUserData {
  user: UserData;
}

export interface GetUserByEmailData {
  user: UserData;
}

export interface GetAllUsersData {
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

export interface SuspendUserData {
  user: UserData;
}

export interface ActivateUserData {
  user: UserData;
}

export interface UploadAvatarData {
  jobId: string;
  message: string;
}

export interface ListInviteesData {
  invitees: UserData[];
  pagination: PaginationMeta;
}

export interface InviteStats {
  total: number;
  byStatus: Record<string, number>;
  byAccountType: Record<string, number>;
}

export interface ListAllInvitesData extends ListInviteesData {
  stats: InviteStats;
}

export interface RegistrationChartEntry {
  date: string;
  count: number;
}

export interface InviteUserMetadata {
  invited_by: string;
  ip_address?: string;
  device_info?: string;
}

export interface InviteUserData {
  user: UserData;
  otp_reference: string;
}

export interface InviteTeamMemberData {
  user: UserData;
}

export interface AddUserData {
  user: UserData;
}

export interface AdminDashboardData {
  total_users: number;
  active_users: number;
  new_users_today: number;
  total_talents: number;
  total_clients: number;
  referral_stats: {
    total_referrals: number;
    active_referrals: number;
  };
  registration_chart: RegistrationChartEntry[];
}
