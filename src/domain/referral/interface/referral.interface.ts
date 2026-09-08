import { AccountType, ReferralStatus } from "@/common";

export interface ReferralSummaryData {
  referral_code: string;
  share_url: string;
  totals: {
    total: number;
    pending: number;
    active: number;
    completed: number;
    cancelled: number;
  };
  time_series: { date: string; count: number }[];
  referred: {
    email: string;
    account_type: AccountType | null;
    status: ReferralStatus;
    commission: string;
    created_at: Date;
  }[];
}

export interface ApplyReferralData {
  applied: boolean;
}

export interface MarkReferredProfileCompleteData {
  updated: boolean;
}

export interface ListAllReferralsData {
  referrals: {
    id: string;
    partner_id: string;
    partner_email: string | null;
    referred_user_id: string | null;
    referred_email: string;
    referred_account_type: AccountType | null;
    status: ReferralStatus;
    commission: string;
    notes: string | null;
    created_at: Date;
  }[];
  stats: {
    total: number;
    byStatus: Record<string, number>;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface UpdateReferralStatusData {
  referral: {
    id: string;
    status: ReferralStatus;
  };
}
