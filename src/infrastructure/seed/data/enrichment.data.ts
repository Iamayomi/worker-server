import {
  AccountLinkType,
  AnalyticsEventType,
  AnalyticsTargetType,
  AuditAction,
  AuditSeverity,
  AuditTargetType,
  BadgeStatus,
  BadgeTier,
  BillingInterval,
  ContentStatus,
  ContentType,
  ConversationStatus,
  DocumentType,
  FraudSeverity,
  FraudSignalStatus,
  FraudSignalType,
  InterviewEventType,
  InterviewParty,
  InterviewRecommendation,
  InterviewRsvpStatus,
  InterviewStatus,
  InterviewType,
  InvoiceStatus,
  JobRiskLevel,
  JobRiskSeverity,
  JobRiskSignalType,
  JobRiskStatus,
  ModerationAction,
  ModerationStatus,
  NotificationCategory,
  NotificationStatus,
  NotificationType,
  OtpStatus,
  OtpType,
  PlanType,
  ReportAction,
  ReportReason,
  ReportStatus,
  SubscriptionStatus,
  VerificationStatus,
  VerificationType,
} from "@/common";
import { NotificationPreferences } from "@/common/interface/notification-preference.interface";
import { DevicePlatform } from "../../database/device-token/device-token.entity";

export const ADMIN_EMAIL = "admin@wokka.com";

export interface ConversationMessageSeed {
  from: "client" | "talent";
  body: string;
}

export interface ConversationSeed {
  key: string;
  clientEmail: string;
  talentEmail: string;
  jobKey: string;
  status: ConversationStatus;
  messages: ConversationMessageSeed[];
}

export const conversationSeeds: ConversationSeed[] = [
  {
    key: "novatech::amina",
    clientEmail: "client@novatech.com",
    talentEmail: "talent.amina@example.com",
    jobKey: "client@novatech.com::Senior Full-Stack Engineer",
    status: ConversationStatus.ACCEPTED,
    messages: [
      {
        from: "client",
        body: "Hi Amina, thanks for applying to the Senior Full-Stack Engineer role. Our team is reviewing your profile and application.",
      },
      {
        from: "talent",
        body: "Thank you Sarah, I am excited about the opportunity and happy to answer any questions about my fintech background.",
      },
      {
        from: "client",
        body: "We would love to schedule a call this week. Does Thursday at 3pm UTC work for you?",
      },
    ],
  },
  {
    key: "orbitlabs::david",
    clientEmail: "client@orbitlabs.com",
    talentEmail: "talent.david@example.com",
    jobKey: "client@orbitlabs.com::DevOps Engineer",
    status: ConversationStatus.ACCEPTED,
    messages: [
      {
        from: "talent",
        body: "Hello, I recently applied for the DevOps Engineer position and wanted to introduce myself.",
      },
      {
        from: "client",
        body: "Great to hear from you David. Your GitOps experience stands out, let us set up a first round interview.",
      },
    ],
  },
];

export interface FollowSeed {
  followerEmail: string;
  followedEmail: string;
}

export const followSeeds: FollowSeed[] = [
  {
    followerEmail: "talent.amina@example.com",
    followedEmail: "talent.michael@example.com",
  },
  {
    followerEmail: "talent.david@example.com",
    followedEmail: "talent.amina@example.com",
  },
  {
    followerEmail: "talent.grace@example.com",
    followedEmail: "talent.lucas@example.com",
  },
  {
    followerEmail: "client@novatech.com",
    followedEmail: "talent.lucas@example.com",
  },
  {
    followerEmail: "client@orbitlabs.com",
    followedEmail: "talent.david@example.com",
  },
];

export interface SavedJobSeed {
  talentEmail: string;
  jobKey: string;
}

export const savedJobSeeds: SavedJobSeed[] = [
  {
    talentEmail: "talent.amina@example.com",
    jobKey: "client@novatech.com::Product Designer",
  },
  {
    talentEmail: "talent.david@example.com",
    jobKey: "client@novatech.com::Senior Full-Stack Engineer",
  },
  {
    talentEmail: "talent.lucas@example.com",
    jobKey: "client@novatech.com::Senior Full-Stack Engineer",
  },
  {
    talentEmail: "talent.grace@example.com",
    jobKey: "client@orbitlabs.com::Frontend Engineer (React)",
  },
];

export interface WorkExperienceSeed {
  talentEmail: string;
  companyName: string;
  role: string;
  description: string;
  startDate: Date;
  endDate: Date | null;
  isCurrent: boolean;
}

export const workExperienceSeeds: WorkExperienceSeed[] = [
  {
    talentEmail: "talent.amina@example.com",
    companyName: "Paystack",
    role: "Senior Backend Engineer",
    description:
      "Built and scaled fintech payment APIs handling millions of requests per day.",
    startDate: new Date("2020-02-01"),
    endDate: null,
    isCurrent: true,
  },
  {
    talentEmail: "talent.amina@example.com",
    companyName: "Andela",
    role: "Full-Stack Engineer",
    description:
      "Shipped client-facing dashboards and backend services across multiple teams.",
    startDate: new Date("2017-06-01"),
    endDate: new Date("2020-01-31"),
    isCurrent: false,
  },
  {
    talentEmail: "talent.david@example.com",
    companyName: "GitLab",
    role: "Site Reliability Engineer",
    description:
      "Led GitOps migration and incident response for a large multi-region platform.",
    startDate: new Date("2019-04-01"),
    endDate: null,
    isCurrent: true,
  },
  {
    talentEmail: "talent.lucas@example.com",
    companyName: "Frontend Foundry",
    role: "Frontend Engineer",
    description:
      "Built accessible, high-performance React applications for product teams.",
    startDate: new Date("2021-01-01"),
    endDate: null,
    isCurrent: true,
  },
  {
    talentEmail: "talent.grace@example.com",
    companyName: "Design Co.",
    role: "Product Designer",
    description:
      "Owned design systems and end-to-end product design for fintech apps.",
    startDate: new Date("2020-05-01"),
    endDate: null,
    isCurrent: true,
  },
];

export interface EducationSeed {
  talentEmail: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: Date;
  endDate: Date | null;
  isCurrent: boolean;
}

export const educationSeeds: EducationSeed[] = [
  {
    talentEmail: "talent.amina@example.com",
    institution: "University of Lagos",
    degree: "B.Sc.",
    fieldOfStudy: "Computer Science",
    startDate: new Date("2013-09-01"),
    endDate: new Date("2017-07-01"),
    isCurrent: false,
  },
  {
    talentEmail: "talent.david@example.com",
    institution: "Covenant University",
    degree: "B.Eng.",
    fieldOfStudy: "Computer Engineering",
    startDate: new Date("2014-09-01"),
    endDate: new Date("2018-07-01"),
    isCurrent: false,
  },
  {
    talentEmail: "talent.lucas@example.com",
    institution: "University of Ibadan",
    degree: "B.Sc.",
    fieldOfStudy: "Software Engineering",
    startDate: new Date("2016-09-01"),
    endDate: new Date("2020-07-01"),
    isCurrent: false,
  },
];

export interface CertificationSeed {
  talentEmail: string;
  name: string;
  issuer: string;
  issueDate: Date;
  expiryDate: Date | null;
  credentialUrl: string;
}

export const certificationSeeds: CertificationSeed[] = [
  {
    talentEmail: "talent.amina@example.com",
    name: "AWS Solutions Architect Associate",
    issuer: "Amazon Web Services",
    issueDate: new Date("2022-03-01"),
    expiryDate: new Date("2025-03-01"),
    credentialUrl: "https://example.com/cert/amina-aws",
  },
  {
    talentEmail: "talent.david@example.com",
    name: "Certified Kubernetes Administrator",
    issuer: "Cloud Native Computing Foundation",
    issueDate: new Date("2021-08-01"),
    expiryDate: new Date("2024-08-01"),
    credentialUrl: "https://example.com/cert/david-cka",
  },
  {
    talentEmail: "talent.grace@example.com",
    name: "Google UX Design Professional",
    issuer: "Google",
    issueDate: new Date("2021-11-01"),
    expiryDate: null,
    credentialUrl: "https://example.com/cert/grace-ux",
  },
];

export interface InterviewSeed {
  key: string;
  applicationKey: string;
  type: InterviewType;
  status: InterviewStatus;
  scheduledAt: Date;
  timezone: string;
  durationMinutes: number;
  videoProvider: string;
  location: string;
  rating: number;
  recommendation: InterviewRecommendation | null;
  feedback: string;
  events: Array<{
    eventType: InterviewEventType;
    fromStatus?: InterviewStatus;
    toStatus?: InterviewStatus;
    actorRole?: string;
    note?: string;
  }>;
  participants: Array<{
    party: InterviewParty;
    rsvpStatus: InterviewRsvpStatus;
    note?: string;
  }>;
}

export const interviewSeeds: InterviewSeed[] = [
  {
    key: "david@orbitlabs::devops",
    applicationKey:
      "talent.david@example.com::client@orbitlabs.com::DevOps Engineer",
    type: InterviewType.VIDEO_CALL,
    status: InterviewStatus.SCHEDULED,
    scheduledAt: asyncNow(7),
    timezone: "Africa/Lagos",
    durationMinutes: 60,
    videoProvider: "google_meet",
    location: "https://meet.example.com/david-devops",
    rating: 0,
    recommendation: null,
    feedback: null,
    events: [
      { eventType: InterviewEventType.CREATED },
      { eventType: InterviewEventType.PARTICIPANT_ADDED },
      { eventType: InterviewEventType.ACCEPTED, actorRole: "talent" },
      { eventType: InterviewEventType.ACCEPTED, actorRole: "client" },
    ],
    participants: [
      {
        party: InterviewParty.TALENT,
        rsvpStatus: InterviewRsvpStatus.ACCEPTED,
        note: "Confirmed first round.",
      },
      {
        party: InterviewParty.CLIENT,
        rsvpStatus: InterviewRsvpStatus.ACCEPTED,
      },
    ],
  },
  {
    key: "lucas@orbitlabs::frontend",
    applicationKey:
      "talent.lucas@example.com::client@orbitlabs.com::Frontend Engineer (React)",
    type: InterviewType.VIDEO_CALL,
    status: InterviewStatus.COMPLETED,
    scheduledAt: asyncNow(-14),
    timezone: "Africa/Lagos",
    durationMinutes: 90,
    videoProvider: "google_meet",
    location: "https://meet.example.com/lucas-frontend",
    rating: 5,
    recommendation: InterviewRecommendation.HIRE,
    feedback:
      "Lucas delivered strong React fundamentals, accessibility focus and clear communication.",
    events: [
      { eventType: InterviewEventType.CREATED },
      { eventType: InterviewEventType.PARTICIPANT_ADDED },
      { eventType: InterviewEventType.ACCEPTED, actorRole: "talent" },
      {
        eventType: InterviewEventType.COMPLETED,
        toStatus: InterviewStatus.COMPLETED,
      },
      { eventType: InterviewEventType.FEEDBACK_SUBMITTED, actorRole: "client" },
    ],
    participants: [
      {
        party: InterviewParty.TALENT,
        rsvpStatus: InterviewRsvpStatus.ACCEPTED,
        note: "Confirmed.",
      },
      {
        party: InterviewParty.CLIENT,
        rsvpStatus: InterviewRsvpStatus.ACCEPTED,
      },
    ],
  },
];

function asyncNow(daysFromNow: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(11, 0, 0, 0);
  return date;
}

export interface SubscriptionSeed {
  userEmail: string;
  plan: PlanType;
  status: SubscriptionStatus;
  interval: BillingInterval;
  amount: number;
  currency: string;
  flwSubscriptionId: string;
  flwPlanId: string;
  txRef: string;
  cancelAtPeriodEnd: boolean;
}

export const subscriptionSeeds: SubscriptionSeed[] = [
  {
    userEmail: "talent.lucas@example.com",
    plan: PlanType.STARTER,
    status: SubscriptionStatus.ACTIVE,
    interval: BillingInterval.MONTHLY,
    amount: 5000,
    currency: "NGN",
    flwSubscriptionId: "flw_sub_seed_001",
    flwPlanId: "flw_plan_seed_001",
    txRef: "seed_tx_001",
    cancelAtPeriodEnd: false,
  },
  {
    userEmail: "client@vertexanalytics.com",
    plan: PlanType.PRO,
    status: SubscriptionStatus.ACTIVE,
    interval: BillingInterval.YEARLY,
    amount: 60000,
    currency: "NGN",
    flwSubscriptionId: "flw_sub_seed_002",
    flwPlanId: "flw_plan_seed_002",
    txRef: "seed_tx_002",
    cancelAtPeriodEnd: false,
  },
  {
    userEmail: "talent.amina@example.com",
    plan: PlanType.STARTER,
    status: SubscriptionStatus.TRIALING,
    interval: BillingInterval.MONTHLY,
    amount: 0,
    currency: "NGN",
    flwSubscriptionId: "flw_sub_seed_003",
    flwPlanId: "flw_plan_seed_001",
    txRef: "seed_tx_003",
    cancelAtPeriodEnd: false,
  },
];

export interface InvoiceSeed {
  userEmail: string;
  subscriptionTxRef: string;
  txRef: string;
  flwTransactionId: string;
  plan: string;
  amount: number;
  currency: string;
  status: InvoiceStatus;
}

export const invoiceSeeds: InvoiceSeed[] = [
  {
    userEmail: "talent.lucas@example.com",
    subscriptionTxRef: "seed_tx_001",
    txRef: "seed_inv_001",
    flwTransactionId: "flw_txn_001",
    plan: PlanType.STARTER,
    amount: 5000,
    currency: "NGN",
    status: InvoiceStatus.PAID,
  },
  {
    userEmail: "client@vertexanalytics.com",
    subscriptionTxRef: "seed_tx_002",
    txRef: "seed_inv_002",
    flwTransactionId: "flw_txn_002",
    plan: PlanType.PRO,
    amount: 60000,
    currency: "NGN",
    status: InvoiceStatus.PAID,
  },
  {
    userEmail: "talent.lucas@example.com",
    subscriptionTxRef: "seed_tx_001",
    txRef: "seed_inv_003",
    flwTransactionId: "flw_txn_003",
    plan: PlanType.STARTER,
    amount: 5000,
    currency: "NGN",
    status: InvoiceStatus.PENDING,
  },
];

export interface WebhookReceiptSeed {
  transactionId: string;
  txRef: string;
  eventType: string;
  payload: Record<string, unknown>;
  status: string;
}

export const webhookReceiptSeeds: WebhookReceiptSeed[] = [
  {
    transactionId: "9829101",
    txRef: "seed_tx_001",
    eventType: "charge.success",
    payload: { currency: "NGN", amount: 5000, status: "successful" },
    status: "processed",
  },
];

export interface GoogleTokenSeed {
  userEmail: string;
  googleEmail: string;
  scopes: string[];
}

export const googleCalendarTokenSeeds: GoogleTokenSeed[] = [
  {
    userEmail: "talent.amina@example.com",
    googleEmail: "amina.sync@gmail.com",
    scopes: ["https://www.googleapis.com/auth/calendar.events"],
  },
  {
    userEmail: "client@novatech.com",
    googleEmail: "sarah.nova@gmail.com",
    scopes: ["https://www.googleapis.com/auth/calendar.events"],
  },
];

export const googleGmailTokenSeeds: GoogleTokenSeed[] = [
  {
    userEmail: "talent.amina@example.com",
    googleEmail: "amina.sync@gmail.com",
    scopes: [
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/gmail.readonly",
    ],
  },
  {
    userEmail: "client@novatech.com",
    googleEmail: "sarah.nova@gmail.com",
    scopes: [
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/gmail.readonly",
    ],
  },
];

export interface DeviceTokenSeed {
  userEmail: string;
  token: string;
  platform: DevicePlatform;
}

export const deviceTokenSeeds: DeviceTokenSeed[] = [
  {
    userEmail: "talent.amina@example.com",
    token: "seed-device-token-amina-ios",
    platform: DevicePlatform.IOS,
  },
  {
    userEmail: "talent.lucas@example.com",
    token: "seed-device-token-lucas-android",
    platform: DevicePlatform.ANDROID,
  },
  {
    userEmail: "client@novatech.com",
    token: "seed-device-token-novatech-web",
    platform: DevicePlatform.WEB,
  },
];

export interface NotificationSeed {
  recipientEmail: string;
  senderEmail: string | null;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  message: string;
  status: NotificationStatus;
}

export const notificationSeeds: NotificationSeed[] = [
  {
    recipientEmail: "talent.amina@example.com",
    senderEmail: "talent.michael@example.com",
    type: NotificationType.IN_APP,
    category: NotificationCategory.FOLLOW,
    title: "New follower",
    message: "michael started following you.",
    status: NotificationStatus.READ,
  },
  {
    recipientEmail: "talent.lucas@example.com",
    senderEmail: "client@orbitlabs.com",
    type: NotificationType.EMAIL,
    category: NotificationCategory.OFFER,
    title: "Offer extended",
    message:
      "Orbit Labs has extended you an offer for Frontend Engineer (React).",
    status: NotificationStatus.SENT,
  },
  {
    recipientEmail: "talent.david@example.com",
    senderEmail: "client@orbitlabs.com",
    type: NotificationType.IN_APP,
    category: NotificationCategory.INTERVIEW,
    title: "Interview scheduled",
    message: "Your DevOps Engineer interview is scheduled for next week.",
    status: NotificationStatus.DELIVERED,
  },
  {
    recipientEmail: "talent.grace@example.com",
    senderEmail: null,
    type: NotificationType.IN_APP,
    category: NotificationCategory.JOB,
    title: "New jobs for you",
    message: "3 matching design roles were posted this week.",
    status: NotificationStatus.PENDING,
  },
];

export interface NotificationPreferenceSeed {
  userEmail: string;
  preferences: Partial<NotificationPreferences>;
}

export const notificationPreferenceSeeds: NotificationPreferenceSeed[] = [
  {
    userEmail: "talent.amina@example.com",
    preferences: {
      applications: { inApp: true, email: true, push: false },
      messages: { inApp: true, email: true, push: true },
    },
  },
  {
    userEmail: "talent.lucas@example.com",
    preferences: {
      jobs: { inApp: true, email: false, push: true },
    },
  },
  {
    userEmail: "client@novatech.com",
    preferences: {
      system: { inApp: true, email: true, push: false },
      offers: { inApp: true, email: true, push: true },
    },
  },
];

export interface OtpSeed {
  reference: string;
  userEmail: string;
  code: string;
  type: OtpType;
  status: OtpStatus;
}

export const otpSeeds: OtpSeed[] = [
  {
    reference: "seed-otp-email-verif-chioma",
    userEmail: "talent.chioma@example.com",
    code: "482519",
    type: OtpType.EMAIL_VERIFICATION,
    status: OtpStatus.VERIFIED,
  },
  {
    reference: "seed-otp-password-reset-diego",
    userEmail: "talent.diego@example.com",
    code: "731204",
    type: OtpType.PASSWORD_RESET,
    status: OtpStatus.PENDING,
  },
  {
    reference: "seed-otp-login-nomsa",
    userEmail: "talent.nomsa@example.com",
    code: "916735",
    type: OtpType.LOGIN,
    status: OtpStatus.EXPIRED,
  },
  {
    reference: "seed-otp-invite-fatima",
    userEmail: "talent.fatima@example.com",
    code: "204813",
    type: OtpType.INVITATION,
    status: OtpStatus.PENDING,
  },
];

export interface ArticleSeed {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  status: ContentStatus;
  authorEmail: string;
}

export const articleSeeds: ArticleSeed[] = [
  {
    slug: "remote-work-in-africa",
    title: "The State of Remote Work in Africa",
    excerpt: "How distributed teams are reshaping the African talent market.",
    content:
      "Remote work has unlocked opportunities for African talent... Distributed teams are now hiring across the continent at record pace.",
    category: "Trends",
    tags: ["remote", "africa", "hiring"],
    status: ContentStatus.PUBLISHED,
    authorEmail: ADMIN_EMAIL,
  },
  {
    slug: "fintech-hiring-guide",
    title: "A Hiring Guide for Fintech Startups",
    excerpt: "Practical tips for hiring senior engineers in fintech.",
    content:
      "Fintech hiring is competitive. Focus on reliability culture, clear compensation bands and a rigorous but humane interview loop.",
    category: "Guides",
    tags: ["fintech", "hiring", "engineering"],
    status: ContentStatus.PUBLISHED,
    authorEmail: ADMIN_EMAIL,
  },
  {
    slug: "portfolio-tips-designers",
    title: "Portfolio Tips for Product Designers",
    excerpt: "What hiring managers really look for in a design portfolio.",
    content:
      "Show process over polish. Hiring designers want to see how you ran research, iterated and shipped.",
    category: "Advice",
    tags: ["design", "portfolio", "career"],
    status: ContentStatus.DRAFT,
    authorEmail: "talent.grace@example.com",
  },
];

export interface PageSeed {
  slug: string;
  title: string;
  heroTitle: string;
  heroSubtitle: string;
  sections: Array<{ heading: string; body: string; bullets: string[] }>;
  status: ContentStatus;
}

export const pageSeeds: PageSeed[] = [
  {
    slug: "about",
    title: "About Wokka",
    heroTitle: "Connecting Africa's best talent",
    heroSubtitle:
      "We help vetted talent find meaningful work with ambitious companies.",
    sections: [
      {
        heading: "Our mission",
        body: "To make the global job market accessible to African professionals.",
        bullets: ["Vetted talent", "Fair hiring", "Remote first"],
      },
    ],
    status: ContentStatus.PUBLISHED,
  },
  {
    slug: "pricing",
    title: "Pricing",
    heroTitle: "Simple, transparent pricing",
    heroSubtitle: "Plans for job seekers and employers.",
    sections: [
      {
        heading: "Plans",
        body: "Start free and upgrade when you need more.",
        bullets: ["Free", "Starter", "Pro"],
      },
    ],
    status: ContentStatus.PUBLISHED,
  },
];

export interface JobAlertSeed {
  userEmail: string;
  role: string;
  location: string;
  country: string;
  salaryMin: number;
  currency: string;
  skills: string[];
}

export const jobAlertSeeds: JobAlertSeed[] = [
  {
    userEmail: "talent.david@example.com",
    role: "Senior Backend Engineer",
    location: "Remote",
    country: "Nigeria",
    salaryMin: 4500000,
    currency: "NGN",
    skills: ["Node.js", "TypeScript", "PostgreSQL"],
  },
  {
    userEmail: "talent.nomsa@example.com",
    role: "Data Analyst",
    location: "Remote",
    country: "South Africa",
    salaryMin: 60000,
    currency: "ZAR",
    skills: ["SQL", "Python", "Power BI"],
  },
  {
    userEmail: "talent.grace@example.com",
    role: "Product Designer",
    location: "Remote",
    country: "Nigeria",
    salaryMin: 2500000,
    currency: "NGN",
    skills: ["Figma", "Design Systems"],
  },
];

export interface JobRiskSeed {
  jobKey: string;
  riskScore: number;
  riskLevel: JobRiskLevel;
  status: JobRiskStatus;
  signals: Array<{
    type: JobRiskSignalType;
    severity: JobRiskSeverity;
    description: string;
  }>;
  adminNote: string | null;
}

export const jobRiskSeeds: JobRiskSeed[] = [
  {
    jobKey: "client@novatech.com::Senior Full-Stack Engineer",
    riskScore: 8,
    riskLevel: JobRiskLevel.NONE,
    status: JobRiskStatus.PASS,
    signals: [
      {
        type: JobRiskSignalType.MISSING_REQUIREMENTS,
        severity: JobRiskSeverity.LOW,
        description: "Requirements section is light on compensation details.",
      },
    ],
    adminNote: null,
  },
  {
    jobKey: "client@orbitlabs.com::Frontend Engineer (React)",
    riskScore: 52,
    riskLevel: JobRiskLevel.MEDIUM,
    status: JobRiskStatus.REVIEW_REQUIRED,
    signals: [
      {
        type: JobRiskSignalType.UNVERIFIED_EMPLOYER,
        severity: JobRiskSeverity.MEDIUM,
        description: "Employer verification documents pending review.",
      },
    ],
    adminNote: "Waiting for company documents before approval.",
  },
];

export interface AuditLogSeed {
  actorEmail: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetIdReference: "self" | "profile" | "article" | "report" | null;
  severity: AuditSeverity;
  ipAddress: string;
}

export const auditLogSeeds: AuditLogSeed[] = [
  {
    actorEmail: ADMIN_EMAIL,
    action: AuditAction.LOGIN,
    targetType: AuditTargetType.USER,
    targetIdReference: "self",
    severity: AuditSeverity.INFO,
    ipAddress: "127.0.0.1",
  },
  {
    actorEmail: ADMIN_EMAIL,
    action: AuditAction.CONTENT_REVIEWED,
    targetType: AuditTargetType.CONTENT,
    targetIdReference: "article",
    severity: AuditSeverity.INFO,
    ipAddress: "127.0.0.1",
  },
  {
    actorEmail: "talent.michael@example.com",
    action: AuditAction.USER_REPORTED,
    targetType: AuditTargetType.USER,
    targetIdReference: "profile",
    severity: AuditSeverity.WARNING,
    ipAddress: "193.34.12.1",
  },
];

export interface AccountLinkSeed {
  userEmail: string;
  linkType: AccountLinkType;
  linkValue: string;
}

export const accountLinkSeeds: AccountLinkSeed[] = [
  {
    userEmail: "talent.amina@example.com",
    linkType: AccountLinkType.EMAIL,
    linkValue: "talent.amina@example.com",
  },
  {
    userEmail: "talent.amina@example.com",
    linkType: AccountLinkType.PHONE,
    linkValue: "+2348090000001",
  },
  {
    userEmail: "talent.amina@example.com",
    linkType: AccountLinkType.IP,
    linkValue: "105.112.30.40",
  },
];

export interface FraudSignalSeed {
  userEmail: string;
  signalType: FraudSignalType;
  severity: FraudSeverity;
  status: FraudSignalStatus;
  description: string;
  ipAddress: string;
  deviceInfo: string;
  reviewedByEmail: string | null;
}

export const fraudSignalSeeds: FraudSignalSeed[] = [
  {
    userEmail: "talent.diego@example.com",
    signalType: FraudSignalType.SUSPICIOUS_LOGIN,
    severity: FraudSeverity.LOW,
    status: FraudSignalStatus.OPEN,
    description: "Login from a new IP region flagged for review.",
    ipAddress: "45.114.44.8",
    deviceInfo: "Chrome 124 / macOS",
    reviewedByEmail: null,
  },
  {
    userEmail: "talent.chioma@example.com",
    signalType: FraudSignalType.MULTIPLE_ACCOUNTS,
    severity: FraudSeverity.MEDIUM,
    status: FraudSignalStatus.REVIEWED,
    description: "Two accounts share the same phone number.",
    ipAddress: "102.89.44.10",
    deviceInfo: "Firefox 125 / Windows",
    reviewedByEmail: ADMIN_EMAIL,
  },
];

export interface AnalyticsEventSeed {
  eventType: AnalyticsEventType;
  targetType: AnalyticsTargetType;
  targetEmail: string | null;
  targetJobKey: string | null;
  actorEmail: string | null;
}

export const analyticsEventSeeds: AnalyticsEventSeed[] = [
  {
    eventType: AnalyticsEventType.PROFILE_VIEW,
    targetType: AnalyticsTargetType.TALENT_PROFILE,
    targetEmail: "talent.amina@example.com",
    targetJobKey: null,
    actorEmail: "client@novatech.com",
  },
  {
    eventType: AnalyticsEventType.PROFILE_VIEW,
    targetType: AnalyticsTargetType.TALENT_PROFILE,
    targetEmail: "talent.lucas@example.com",
    targetJobKey: null,
    actorEmail: "client@orbitlabs.com",
  },
  {
    eventType: AnalyticsEventType.JOB_VIEW,
    targetType: AnalyticsTargetType.JOB,
    targetEmail: null,
    targetJobKey: "client@novatech.com::Senior Full-Stack Engineer",
    actorEmail: "talent.lucas@example.com",
  },
  {
    eventType: AnalyticsEventType.RESUME_DOWNLOAD,
    targetType: AnalyticsTargetType.TALENT_PROFILE,
    targetEmail: "talent.amina@example.com",
    targetJobKey: null,
    actorEmail: "client@novatech.com",
  },
];

export interface HireRatingSeed {
  applicationKey: string;
  rating: number;
  review: string;
}

export const hireRatingSeeds: HireRatingSeed[] = [
  {
    applicationKey:
      "talent.lucas@example.com::client@orbitlabs.com::Frontend Engineer (React)",
    rating: 5,
    review:
      "Excellent demonstration of frontend fundamentals and product sense.",
  },
];

export interface UserReportSeed {
  reporterEmail: string;
  reportedEmail: string;
  reason: ReportReason;
  description: string;
  status: ReportStatus;
  actionTaken: ReportAction;
  adminEmail: string | null;
  adminNote: string | null;
}

export const userReportSeeds: UserReportSeed[] = [
  {
    reporterEmail: "talent.michael@example.com",
    reportedEmail: "talent.diego@example.com",
    reason: ReportReason.SPAM,
    description:
      "Unsolicited repeated messages about an off-platform payment scheme.",
    status: ReportStatus.UNDER_REVIEW,
    actionTaken: ReportAction.NONE,
    adminEmail: null,
    adminNote: null,
  },
  {
    reporterEmail: "talent.amina@example.com",
    reportedEmail: "talent.samuel@example.com",
    reason: ReportReason.HARASSMENT,
    description: "Aggressive comments on a shared job thread.",
    status: ReportStatus.RESOLVED,
    actionTaken: ReportAction.WARNING,
    adminEmail: ADMIN_EMAIL,
    adminNote: "Warning issued to the reported user.",
  },
];

export interface UserBlockSeed {
  blockerEmail: string;
  blockedEmail: string;
  reason: string;
}

export const userBlockSeeds: UserBlockSeed[] = [
  {
    blockerEmail: "talent.michael@example.com",
    blockedEmail: "talent.diego@example.com",
    reason: "Blocked after repeated spam messages.",
  },
];

export interface ContentReportSeed {
  reporterEmail: string;
  targetType: ContentType;
  targetDescription: string;
  reason: ReportReason;
  description: string;
  status: ModerationStatus;
  actionTaken: ModerationAction;
  adminEmail: string | null;
  adminNote: string | null;
}

export const contentReportSeeds: ContentReportSeed[] = [
  {
    reporterEmail: "talent.amina@example.com",
    targetType: ContentType.ARTICLE,
    targetDescription: "slug: fintech-hiring-guide",
    reason: ReportReason.INAPPROPRIATE_CONTENT,
    description: "Outdated salary figures that mislead job seekers.",
    status: ModerationStatus.PENDING,
    actionTaken: ModerationAction.NONE,
    adminEmail: null,
    adminNote: null,
  },
  {
    reporterEmail: "talent.david@example.com",
    targetType: ContentType.MESSAGE,
    targetDescription: "conversation: novatech::amina",
    reason: ReportReason.SCAM,
    description: "No longer relevant, marked as resolved after review.",
    status: ModerationStatus.RESOLVED,
    actionTaken: ModerationAction.NONE,
    adminEmail: ADMIN_EMAIL,
    adminNote: "Reviewed and dismissed.",
  },
];

export interface UserBadgeSeed {
  userEmail: string;
  tier: BadgeTier;
  status: BadgeStatus;
  txRef: string | null;
}

export const userBadgeSeeds: UserBadgeSeed[] = [
  {
    userEmail: "talent.lucas@example.com",
    tier: BadgeTier.BLUE,
    status: BadgeStatus.ACTIVE,
    txRef: "seed_badge_001",
  },
  {
    userEmail: "talent.amina@example.com",
    tier: BadgeTier.GOLD,
    status: BadgeStatus.ACTIVE,
    txRef: "seed_badge_002",
  },
];

export interface UserDocumentSeed {
  userEmail: string;
  verificationStatus: VerificationStatus;
  verificationType: VerificationType;
  documentUrls: string[];
  documentTypes: DocumentType[];
  submittedAt: Date;
}

export const userDocumentSeeds: UserDocumentSeed[] = [
  {
    userEmail: "talent.amina@example.com",
    verificationStatus: VerificationStatus.VERIFIED,
    verificationType: VerificationType.IDENTITY,
    documentUrls: ["https://example.com/documents/amina-passport.pdf"],
    documentTypes: [DocumentType.PASSPORT],
    submittedAt: asyncNow(-30),
  },
  {
    userEmail: "talent.chioma@example.com",
    verificationStatus: VerificationStatus.PENDING,
    verificationType: VerificationType.IDENTITY,
    documentUrls: ["https://example.com/documents/chioma-nid.pdf"],
    documentTypes: [DocumentType.NATIONAL_ID],
    submittedAt: asyncNow(-3),
  },
  {
    userEmail: "client@vertexanalytics.com",
    verificationStatus: VerificationStatus.VERIFIED,
    verificationType: VerificationType.BACKGROUND,
    documentUrls: ["https://example.com/documents/vertex-reg.pdf"],
    documentTypes: [DocumentType.BUSINESS_REGISTRATION],
    submittedAt: asyncNow(-60),
  },
];
