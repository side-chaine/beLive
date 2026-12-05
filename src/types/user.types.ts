/**
 * User Profile Types
 * Guest model with progressive profile — offline-first, no passwords/email.
 */

export type AuthState = 'guest' | 'named' | 'returning';

export interface UserProfile {
  id: string;
  name: string;
  emoji?: string;
  createdAt: string;
  lastSeenAt: string;
  preferences?: UserProfilePreferences;
  isGuest: boolean;
  pinHash?: string;
  /** Server-side ID, появляется при миграции на сервер */
  serverId?: string;
  /** Статус миграции: local → migrating → synced */
  migrationStatus?: 'local' | 'migrating' | 'synced';
  /** Провайдер авторизации */
  authProvider?: 'google' | 'guest';
  /** Email пользователя (только для OAuth) */
  email?: string;
  /** URL аватара (только для OAuth, Google) */
  avatarUrl?: string;
  /** ⚠️ TECH DEBT: localStorage JWT. v3.0 → httpOnly cookie через CF Worker */
  authToken?: string;
  /** Персональный API-ключ MVSEP (опционально, свой ключ — без лимита beLive) */
  mvsepApiKey?: string | null;
}

export interface OnboardingStep {
  step: 'welcome' | 'name' | 'avatar' | 'done';
  completed: boolean;
}

export interface OnboardingProgress {
  step1Done: boolean;
  step2Done: boolean;
  activeStep: number;
}

export function isUserProfile(obj: unknown): obj is UserProfile {
  if (!obj || typeof obj !== 'object') {return false;}
  const o = obj as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.name === 'string' &&
    (o.emoji === undefined || typeof o.emoji === 'string') &&
    typeof o.createdAt === 'string' &&
    typeof o.lastSeenAt === 'string'
  );
}

export type BillyMood = 'quiet' | 'helpful' | 'attentive';

export interface UserStats {
  userId: string;
  serverId?: string;
  totalTracks: number;
  totalSessions: number;
  totalPracticeMinutes: number;
  currentStreak: number;
  longestStreak: number;
  lastPracticeDate: string | null;
  milestones: UserMilestone[];
  updatedAt: string;
}

export interface UserMilestone {
  id: string;
  type: MilestoneType;
  achievedAt: string;
  data?: Record<string, unknown>;
}

export type MilestoneType =
  | 'first_track'
  | 'first_sync'
  | 'first_recording'
  | 'streak_3'
  | 'streak_7'
  | 'streak_30';

export interface UserProfilePreferences {
  theme?: string;
  language?: string;
  billyMood?: BillyMood;
  /** TASK A: строгая октава по умолчанию + явный, протухающий профиль певца. */
  vocalProfile?: VocalProfile;
}

/**
 * k* не должен становиться пожизненным приговором голоса.
 * 'pinned' ставит только пользователь; оценщик в этом режиме ничего не меняет молча.
 */
export interface VocalProfile {
  octShiftK: -1 | 0 | 1 | null;
  octShiftMode: 'auto' | 'pinned';
  /** ISO-время последнего подтверждения; null = никогда не подтверждался. */
  octShiftConfirmedAt: string | null;
  /** Сколько независимых сессий подряд дали тот же k. Авто-пин предлагается при >= 2. */
  octShiftSessions: number;
  /** После TTL k обнуляется и переоценивается: голос меняется, приговор — нет. */
  octShiftTtlDays: number;
}

export const VOCAL_PROFILE_TTL_DAYS = 30;

export function defaultVocalProfile(): VocalProfile {
  return {
    octShiftK: null,
    octShiftMode: 'auto',
    octShiftConfirmedAt: null,
    octShiftSessions: 0,
    octShiftTtlDays: VOCAL_PROFILE_TTL_DAYS,
  };
}

/** Протухший auto-профиль = строгая оценка (k=null), а не доверие старому k. */
export function isVocalProfileExpired(p: VocalProfile, now: Date = new Date()): boolean {
  if (p.octShiftMode === 'pinned') { return false; }
  if (!p.octShiftConfirmedAt) { return true; }
  const t = Date.parse(p.octShiftConfirmedAt);
  if (!Number.isFinite(t)) { return true; }
  return now.getTime() - t > p.octShiftTtlDays * 86400000;
}

export interface GuestMigrationResult {
  profileId: string;
  tracksMigrated: number;
  settingsMigrated: number;
}

export interface UserState {
  currentUserId: string | null;
  isOnboarded: boolean;
  showOnboarding: boolean;
}
