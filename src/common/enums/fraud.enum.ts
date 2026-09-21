export enum FraudSignalType {
  MULTIPLE_ACCOUNTS = "multiple_accounts",
  SUSPICIOUS_LOGIN = "suspicious_login",
  NEW_DEVICE = "new_device",
  VELOCITY = "velocity",
  IP_MISMATCH = "ip_mismatch",
  PROXY_VPN = "proxy_vpn",
  BULK_ACTION = "bulk_action",
  OFF_PLATFORM_PAYMENT = "off_platform_payment",
  URGENCY_PRESSURE = "urgency_pressure",
  CONTACT_INFO_SHARING = "contact_info_sharing",
  SUSPICIOUS_LINKS = "suspicious_links",
  PHISHING_ATTEMPT = "phishing_attempt",
}

export enum FraudSeverity {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  CRITICAL = "critical",
}

export enum FraudSignalStatus {
  OPEN = "open",
  REVIEWED = "reviewed",
  DISMISSED = "dismissed",
}
