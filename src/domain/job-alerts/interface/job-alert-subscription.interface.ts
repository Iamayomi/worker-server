export interface JobAlertSubscriptionProps {
  id?: string;
  email: string;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface JobAlertSubscriptionData {
  id: string;
  email: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscribeJobAlertInput {
  email: string;
}

export interface UnsubscribeJobAlertInput {
  email: string;
}

export interface JobAlertDigestData {
  attempted: number;
  sent: number;
  failed: number;
}
