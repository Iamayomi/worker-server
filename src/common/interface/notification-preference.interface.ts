export type NotificationChannel = "inApp" | "email" | "push";

export interface ChannelPreferences {
  inApp: boolean;
  email: boolean;
  push: boolean;
}

export type NotificationPreferenceCategory =
  "applications" | "offers" | "jobs" | "system" | "auth" | "messages";

export type NotificationPreferences = Record<
  NotificationPreferenceCategory,
  ChannelPreferences
>;

export interface NotificationPreferenceProps {
  id?: string;
  user_id: string;
  preferences: Partial<NotificationPreferences>;
  created_at: Date;
  updated_at: Date;
}

export const DEFAULT_CHANNEL_PREFERENCES: ChannelPreferences = {
  inApp: true,
  email: true,
  push: true,
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  applications: { ...DEFAULT_CHANNEL_PREFERENCES },
  offers: { ...DEFAULT_CHANNEL_PREFERENCES },
  jobs: { ...DEFAULT_CHANNEL_PREFERENCES },
  system: { ...DEFAULT_CHANNEL_PREFERENCES },
  auth: { ...DEFAULT_CHANNEL_PREFERENCES },
  messages: { ...DEFAULT_CHANNEL_PREFERENCES },
};

const CATEGORY_TO_PREFERENCE_KEY: Record<
  string,
  NotificationPreferenceCategory
> = {
  auth: "auth",
  system: "system",
  job: "jobs",
  application: "applications",
  offer: "offers",
  chat: "messages",
  follow: "system",
};

export function preferenceKeyForCategory(
  category: string,
): NotificationPreferenceCategory | null {
  return CATEGORY_TO_PREFERENCE_KEY[category] ?? null;
}

export function resolvePreferences(
  stored?: Partial<NotificationPreferences> | null,
): NotificationPreferences {
  const resolved: NotificationPreferences = {
    applications: { ...DEFAULT_CHANNEL_PREFERENCES },
    offers: { ...DEFAULT_CHANNEL_PREFERENCES },
    jobs: { ...DEFAULT_CHANNEL_PREFERENCES },
    system: { ...DEFAULT_CHANNEL_PREFERENCES },
    auth: { ...DEFAULT_CHANNEL_PREFERENCES },
    messages: { ...DEFAULT_CHANNEL_PREFERENCES },
  };

  if (!stored) {
    return resolved;
  }

  const categories = Object.keys(resolved) as NotificationPreferenceCategory[];
  for (const category of categories) {
    const channels = stored[category];
    if (!channels) continue;
    resolved[category] = {
      inApp: channels.inApp ?? resolved[category].inApp,
      email: channels.email ?? resolved[category].email,
      push: channels.push ?? resolved[category].push,
    };
  }

  return resolved;
}

export function isChannelEnabled(
  preferences: NotificationPreferences,
  category: string,
  channel: NotificationChannel,
): boolean {
  const key = preferenceKeyForCategory(category);
  if (!key) {
    return true;
  }
  return preferences[key][channel];
}

export function mergePreferences(
  current: NotificationPreferences,
  patch: Partial<
    Record<NotificationPreferenceCategory, Partial<ChannelPreferences>>
  >,
): NotificationPreferences {
  const categories = Object.keys(current) as NotificationPreferenceCategory[];
  for (const category of categories) {
    const channels = patch[category];
    if (!channels) continue;
    current[category] = {
      inApp: channels.inApp ?? current[category].inApp,
      email: channels.email ?? current[category].email,
      push: channels.push ?? current[category].push,
    };
  }
  return current;
}
