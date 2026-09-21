import type {
  VerificationStatus,
  VerificationType,
  BadgeTier,
  BadgeStatus,
  DocumentType,
} from "@/common";

export interface VerificationData {
  verificationStatus: VerificationStatus;
  verificationType: VerificationType | null;
  badgeTier: BadgeTier;
  badgeStatus: BadgeStatus;
  badgeLabel: string | null;
  badgeExpiresAt: string | null;
  badgePurchasedAt: string | null;
  documentUrls: string[];
  documentTypes: DocumentType[];
  notes: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  eligibleTier: BadgeTier;
  eligibleDocumentTypes: DocumentType[];
  badgePriceNgn: number | null;
  badgeDurationDays: number;
  canPurchase: boolean;
  reasons: string[];
}

export interface AdminVerificationListItemData {
  id: string;
  userId: string;
  email: string | null;
  accountType: string | null;
  userName: string | null;
  verificationStatus: VerificationStatus;
  verificationType: VerificationType | null;
  badgeTier: BadgeTier;
  badgeStatus: BadgeStatus;
  badgeExpiresAt: string | null;
  documentUrls: string[];
  documentTypes: DocumentType[];
  notes: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdAt: string;
}

export interface AdminVerificationListData {
  items: AdminVerificationListItemData[];
  total: number;
  statusCounts: {
    pending: number;
    verified: number;
    rejected: number;
    unverified: number;
  };
}

export interface AdminReviewVerificationData {
  id: string;
  userId: string;
  email: string | null;
  verificationStatus: VerificationStatus;
  badgeTier: BadgeTier;
  badgeStatus: BadgeStatus;
  badgeExpiresAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  note?: string | null;
}
