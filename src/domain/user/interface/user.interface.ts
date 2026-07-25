import { UserStatus, UserRole } from "@/common";

export interface UserProps {
  id?: string;
  email: string;
  full_name?: string;
  username?: string;
  phone?: string;
  password_hash?: string;
  is_email_verified: boolean;
  status: UserStatus;
  roles: UserRole[];
  avatar_url?: string;
  provider?: string;
  provider_id?: string;
  language: string;
  last_login_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface UserResponse {
  id: string;
  email: string;
  full_name?: string;
  username?: string;
  phone?: string;
  status: UserStatus;
  roles: UserRole[];
  is_email_verified: boolean;
  avatar_url?: string;
  provider?: string;
  language: string;
  last_login_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserInput {
  email: string;
  full_name?: string;
  username?: string;
  phone?: string;
  password?: string;
  avatar_url?: string;
  provider?: string;
  provider_id?: string;
  roles?: UserRole[];
}

export interface UpdateUserInput {
  full_name?: string;
  username?: string;
  phone?: string;
  avatar_url?: string;
  language?: string;
}
