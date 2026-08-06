import { AccountLinkType } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface AccountLinkProps {
  id?: string;
  user_id: string;
  link_type: AccountLinkType;
  link_value: string;
  first_seen_at: Date;
  last_seen_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface AccountLinkData {
  id: string;
  user_id: string;
  link_type: AccountLinkType;
  link_value: string;
  first_seen_at: Date;
  last_seen_at: Date;
  created_at: Date;
}

export interface DuplicateGroupData {
  link_type: AccountLinkType;
  link_value: string;
  users: Array<{
    id: string;
    email: string;
    status: string;
    created_at: Date;
    last_login_at?: Date | null;
  }>;
}

export interface DetectDuplicatesData {
  groups: DuplicateGroupData[];
  total: number;
  pagination: PaginationMeta;
}

export interface MergeAccountsData {
  primaryUserId: string;
  mergedUserId: string;
  email: string;
  message: string;
}
