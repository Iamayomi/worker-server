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
    created_at: Date;
  }[];
}

export interface ApplyReferralData {
  applied: boolean;
}

export interface MarkReferredProfileCompleteData {
  updated: boolean;
}
