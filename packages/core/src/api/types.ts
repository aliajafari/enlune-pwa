/**
 * DTOs hand-written from the backend (period-app-tracker, apps/api, routes under /v1).
 * Keep in sync with the controllers/presenters there and docs/api/*.md.
 */

export type IsoDateTime = string;
/** Strict `YYYY-MM-DD` local calendar date. */
export type LocalDate = string;

export type SessionInfo = { id: string; expiresAt: IsoDateTime };

/** Token fields shared by every response that issues a session. */
export type SessionTokens = {
  session: SessionInfo;
  accessToken: string;
  accessTokenExpiresAt: IsoDateTime;
  refreshToken: string;
  refreshTokenExpiresAt: IsoDateTime;
};

// POST /v1/auth/register
export type RegisterRequest = { email: string; password: string; name: string };
export type RegisterResponse =
  | ({
      accountId: string;
      identityId: string;
      isNewAccount: true;
      emailVerificationRequired: false;
    } & SessionTokens)
  | {
      accountId: string;
      identityId: string;
      isNewAccount: true;
      emailVerificationRequired: true;
      emailVerificationTokenExpiresAt: IsoDateTime;
    };

// POST /v1/auth/login
export type LoginRequest = { email: string; password: string };
export type LoginResponse = {
  accountId: string;
  identityId: string;
  isNewAccount: false;
  emailVerified: boolean;
} & SessionTokens;

// POST /v1/auth/oauth/google | /v1/auth/oauth/apple
export type OAuthProvider = 'google' | 'apple';
export type OAuthRequest = { idToken: string; name?: string };
export type OAuthResponse = {
  accountId: string;
  identityId: string;
  isNewAccount: boolean;
  email: string;
} & SessionTokens;

// POST /v1/auth/email-verification/request | verify
export type EmailRequest = { email: string };
export type EmailVerificationRequestResponse = { sent: true };
export type VerifyEmailRequest = { token: string };
export type VerifyEmailResponse = { accountId: string; identityId: string; emailVerified: true };

// POST /v1/auth/password-recovery/request | reset
export type PasswordRecoveryRequestResponse = { accepted: true };
export type ResetPasswordRequest = { token: string; password: string };
export type ResetPasswordResponse = {
  reset: true;
  sessionRevocation: 'all_previous_sessions_revoked';
};

// POST /v1/auth/refresh
export type RefreshRequest = { refreshToken: string };
export type RefreshResponse = SessionTokens;

// POST /v1/auth/logout
export type LogoutRequest = { refreshToken: string; installationId?: string };

// GET /v1/me/context
export type MeContext = {
  account: {
    id: string;
    authenticated: true;
    active: boolean;
    status: 'active' | 'blocked' | 'deleted' | string | null;
    /** Sign-in email; missing on backends before period-app-tracker#28. */
    email?: string | null;
  };
  profile: {
    exists: boolean;
    onboardingCompleted: boolean;
    displayName: string | null;
    locale: string | null;
    timezone: string | null;
    birthYear: number | null;
    birthDate: LocalDate | null;
    age: number | null;
    usualCycleLengthDays: number | null;
    usualPeriodLengthDays: number | null;
    completedAt: IsoDateTime | null;
  };
  doctor: {
    hasProfile: boolean;
    profileId: string | null;
    status: string | null;
    canEnterDoctorExperience: boolean;
  };
  partner: {
    hasActiveLink: boolean;
    linkId: string | null;
    perspective: 'user' | 'partner' | null;
    permissions: string[];
  };
  subscription: {
    active: boolean;
    plan: SubscriptionPlan | null;
    expiresAt: IsoDateTime | null;
    features: string[];
  };
};

// GET /v1/me/subscription, POST /v1/me/subscription/{simulate-purchase,cancel}
export type SubscriptionPlan = 'monthly' | 'yearly';
export type Subscription = {
  active: boolean;
  plan: SubscriptionPlan | null;
  /**
   * web: RevenueCat Web Billing (bought in the web app); test_store: RevenueCat Test Store
   * (development); promotional: granted in RevenueCat.
   */
  source:
    | 'simulated'
    | 'app_store'
    | 'play_store'
    | 'web'
    | 'test_store'
    | 'promotional'
    | 'other'
    | null;
  startedAt: IsoDateTime | null;
  expiresAt: IsoDateTime | null;
  autoRenew: boolean;
  /** Paid features the account has; empty without a subscription. */
  features: string[];
  doctorVisitDiscountPercent: number;
  /** True when the backend offers the development-only simulated purchase. */
  simulationAvailable: boolean;
  /** Free trial (backend premium-gating release; absent on older servers). */
  trialing?: boolean;
  trialEndsAt?: IsoDateTime | null;
  /** False once the account used its one trial or has a paid plan. */
  trialEligible?: boolean;
  /** True when the backend reads store purchases from RevenueCat (POST .../sync works). */
  storeBillingAvailable?: boolean;
  /** True for App Store / Play / Test Store plans: renewal is changed in the store, not cancel. */
  storeManaged?: boolean;
  /** Public RevenueCat Web Billing key (rcb_...) for the web checkout; null when web can't sell. */
  webBillingApiKey?: string | null;
};

// POST | GET /v1/me/consultations/:id/review, GET /v1/doctors/:id/reviews
export type DoctorReview = {
  id: string;
  consultationId: string;
  /** Whole stars, 1 to 5. */
  rating: number;
  comment: string | null;
  createdAt: IsoDateTime;
};
export type SubmitReviewRequest = { rating: number; comment?: string };
export type DoctorReviewsPage = {
  summary: { count: number; average: number | null };
  items: DoctorReview[];
  /** Pass as `before` for the next page; null at the end. */
  nextBefore: IsoDateTime | null;
};

// GET /v1/me/faq?q= (needs the faq_bot feature, otherwise 402)
export type FaqItem = { id: string; category: string; question: string; answer: string };
export type FaqList = { items: FaqItem[] };

// GET | PATCH /v1/me/profile
export type Profile = {
  accountId: string;
  displayName: string | null;
  locale: string | null;
  timezone: string | null;
  birthYear: number | null;
  birthDate: LocalDate | null;
  age: number | null;
  usualCycleLengthDays: number | null;
  usualPeriodLengthDays: number | null;
  completedAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  /** API path such as `/v1/me/avatar?v=<ms>` (owner-only, Bearer); null without a photo. */
  avatarUrl?: string | null;
};
/**
 * Onboarding is complete once both `locale` and `timezone` are set (backend rule).
 * Cycle fields: birthYear (current year - 120 .. current year - 10), usualCycleLengthDays 21..45,
 * usualPeriodLengthDays 1..10. Each nullable field is cleared with `null`.
 */
export type UpdateProfileRequest = {
  displayName?: string | null;
  locale?: string;
  timezone?: string;
  birthYear?: number | null;
  /** `YYYY-MM-DD`; sets birthYear to its year. `null` clears both. */
  birthDate?: LocalDate | null;
  usualCycleLengthDays?: number | null;
  usualPeriodLengthDays?: number | null;
};

// PUT /v1/me/cycle/bleeding-days/:date
export type BleedingLevel = 'spotting' | 'light' | 'medium' | 'heavy';
export type UpsertBleedingDayRequest = { level: BleedingLevel };
export type BleedingDay = {
  accountId: string;
  localDate: LocalDate;
  level: BleedingLevel;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
};

// GET /v1/me/cycles: periods rebuilt from the logged bleeding days
export type Period = {
  startDate: LocalDate;
  endDate: LocalDate;
  bleedingDays: number;
  cycleLengthFromPrevious: number | null;
};

// GET /v1/me/cycles/history: newest first. Free plans get the latest 3 (limited) and no stats;
// the `cycle_history` feature returns every cycle and the stats.
export type CycleHistoryEntry = {
  startDate: LocalDate;
  endDate: LocalDate;
  periodLengthDays: number;
  /** Days to the next start; null for the current cycle. */
  cycleLengthDays: number | null;
};
export type CycleHistoryStats = {
  cycleCount: number;
  averageCycleLengthDays: number | null;
  averagePeriodLengthDays: number;
  shortestCycleLengthDays: number | null;
  longestCycleLengthDays: number | null;
};
export type CycleHistory = {
  cycles: CycleHistoryEntry[];
  totalCount: number;
  limited: boolean;
  stats: CycleHistoryStats | null;
};

// GET /v1/me/recommendations?date= (402 recommendations without Plus). Keys are worded by the app.
export type Recommendation = {
  key: string;
  type: 'meal' | 'lifestyle';
  matchedReasons: string[];
};
export type RecommendationsResponse = {
  date: LocalDate;
  cyclePhase: 'menstrual' | 'follicular' | 'ovulatory' | 'luteal' | 'unknown';
  recommendations: Recommendation[];
  disclaimer: string;
};

// GET /v1/me/predictions/cycle (404 until one period is logged)
export type DateRange = { startDate: LocalDate; endDate: LocalDate };
export type PredictionSource = { days: number; source: 'history' | 'default'; sampleSize: number };
export type CyclePrediction = {
  nextPeriod: DateRange;
  probableOvulationDate: LocalDate;
  fertileWindow: DateRange;
  cycleLength: PredictionSource;
  periodLength: PredictionSource;
  confidence: 'low' | 'medium';
  disclaimer: 'estimate_not_medical_advice';
};

// GET /v1/me/daily-logs?from&to (at most 62 days) and GET | PUT /v1/me/daily-logs/:date
export type CalendarDaySummary = {
  localDate: LocalDate;
  hasDailyLog: boolean;
  hasBleeding: boolean;
  bleedingLevel: BleedingLevel | null;
  symptomCount: number;
  moodCount: number;
  hasPain: boolean;
  hasEnergy: boolean;
};
export type CalendarSummary = { from: LocalDate; to: LocalDate; days: CalendarDaySummary[] };
/** Pain and energy are 0..10 or null; symptoms (max 20) and moods (max 10) are short labels. */
export type UpsertDailyLogRequest = {
  symptoms: string[];
  moods: string[];
  painLevel: number | null;
  energyLevel: number | null;
  note: string | null;
};
export type DailyLog = UpsertDailyLogRequest & {
  accountId: string;
  localDate: LocalDate;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
};

// GET /v1/doctors (verified doctors only). specialty, bio and rating arrive with a later backend
// release; until then they are missing, so they are optional here.
export type DoctorSummary = {
  id: string;
  displayName: string;
  specialty?: string | null;
  bio?: string | null;
  rating?: { count: number; average: number | null };
};

// GET | PATCH /v1/doctor/profile: the signed-in doctor's own profile. 404 without a doctor
// profile (or a suspended one). Name and verification are managed by the back office.
export type OwnDoctorProfile = {
  id: string;
  displayName: string;
  status: 'pending' | 'verified';
  verifiedAt: IsoDateTime | null;
  specialty: string | null;
  bio: string | null;
  rating: { count: number; average: number | null };
};
/** `null` clears a field; a missing key keeps it. */
export type UpdateOwnDoctorProfileRequest = {
  specialty?: string | null;
  bio?: string | null;
};

// /v1/me/consultations, /v1/doctor/consultations, GET /v1/consultations/:id
export type ConsultationStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'closed';
export type ConsultationRole = 'user' | 'doctor';
export type Consultation = {
  id: string;
  doctor: { id: string; displayName: string };
  viewerRole: ConsultationRole;
  status: ConsultationStatus;
  acceptedAt: IsoDateTime | null;
  rejectedAt: IsoDateTime | null;
  cancelledAt: IsoDateTime | null;
  closedAt: IsoDateTime | null;
  closedBy: ConsultationRole | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  /** closedAt + 72 h: chat messages and files are deleted for both sides then. */
  chatPurgeAt?: IsoDateTime | null;
  chatPurged?: boolean;
};

export type AttachmentKind = 'image' | 'pdf' | 'audio';
export type AttachmentContentType =
  'image/jpeg' | 'image/png' | 'application/pdf' | 'audio/mp4' | 'audio/mpeg' | 'audio/ogg';
export type MessageAttachment = {
  id: string;
  fileName: string;
  kind: AttachmentKind;
  contentType: AttachmentContentType;
  sizeBytes: number;
  hasThumbnail: boolean;
};
export type ConsultationMessage = {
  id: string;
  consultationId: string;
  senderRole: ConsultationRole;
  text: string | null;
  attachments: MessageAttachment[];
  createdAt: IsoDateTime;
  readAt: IsoDateTime | null;
};
export type ConsultationMessagesPage = { items: ConsultationMessage[]; nextCursor: string | null };
/** Text (1..2000 characters after trimming), up to four ready attachments, or both. */
export type SendMessageRequest = { text?: string; attachmentIds?: string[] };

// POST /v1/consultations/:id/attachments and the attachment status / download routes
export type CreateAttachmentRequest = {
  fileName: string;
  contentType: AttachmentContentType;
  /** At most 10 MiB. */
  sizeBytes: number;
};
export type AttachmentUpload = {
  attachmentId: string;
  method: 'PUT';
  uploadUrl: string;
  requiredHeaders: Record<string, string>;
  expiresAt: IsoDateTime;
};
export type AttachmentStatus =
  'awaiting_upload' | 'pending_scan' | 'processing' | 'ready' | 'rejected' | 'expired';
export type Attachment = {
  id: string;
  fileName: string;
  kind: AttachmentKind;
  status: AttachmentStatus;
  contentType: string;
  sizeBytes: number;
  rejectionCode: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
};
export type AttachmentDownload = { url: string; expiresAt: IsoDateTime };

// GET /v1/auth/sessions, DELETE /v1/auth/sessions/:id, POST /v1/auth/logout-all
export type ActiveSession = {
  id: string;
  current: boolean;
  /** Label the app set for that device; null for older sessions. */
  deviceName?: string | null;
  active: boolean;
  createdAt: IsoDateTime;
  lastUsedAt: IsoDateTime;
  expiresAt: IsoDateTime;
  revokedAt: IsoDateTime | null;
};
export type SessionsResponse = { sessions: ActiveSession[] };

// GET | PATCH /v1/me/notification-preferences (quiet hours are local `HH:mm`, both or neither)
export type NotificationPreferences = {
  accountId: string;
  enabled: boolean;
  emotionMessagesEnabled: boolean;
  /** "Your period may start in 2 days". Optional: older backends do not send it. */
  periodRemindersEnabled?: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
};
export type UpdateNotificationPreferencesRequest = Partial<
  Pick<
    NotificationPreferences,
    | 'enabled'
    | 'emotionMessagesEnabled'
    | 'periodRemindersEnabled'
    | 'quietHoursStart'
    | 'quietHoursEnd'
  >
>;

// GET /v1/me/notifications (newest first, cursor paged), unread-count, :id/read, read-all.
// Items carry a template key, never text: the app writes the copy (push text stays generic).
export type NotificationCategory =
  'partner_emotion_message' | 'consultation_lifecycle' | 'consultation_chat' | 'cycle_reminder';
export type NotificationItem = {
  id: string;
  category: NotificationCategory;
  templateKey: string;
  referenceId: string;
  deepLink: { destination: 'partner' | 'consultation' | 'today'; consultationId?: string };
  readAt: IsoDateTime | null;
  createdAt: IsoDateTime;
};
export type NotificationsPage = { items: NotificationItem[]; nextCursor: string | null };
export type NotificationUnreadCount = { unreadCount: number };

// POST /v1/me/push-devices (registering the same installation rotates its token),
// DELETE /v1/me/push-devices/:installationId on sign-out.
export type RegisterPushDeviceRequest = {
  installationId: string;
  platform: 'ios' | 'android' | 'web';
  /** `webpush`: the token is the browser's PushSubscription as JSON. */
  provider: 'expo' | 'webpush';
  pushToken: string;
  deviceLabel?: string;
};
export type PushDevice = {
  id: string;
  installationId: string;
  platform: 'ios' | 'android' | 'web';
  provider: 'apns' | 'fcm' | 'expo' | 'webpush';
  deviceLabel: string | null;
  active: boolean;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
};

// GET /v1/me/export: the caller's own data as JSON (shape documented in backend
// docs/api/account-lifecycle.md; the app only saves it, so it stays opaque here).
export type DataExport = { formatVersion: number; exportedAt: IsoDateTime } & Record<
  string,
  unknown
>;
// GET/POST /v1/me/health-data-consent: explicit consent to process health data, per text version.
// POST answers 409 { currentVersion } when the app sent an outdated version.
export type HealthDataConsent = {
  currentVersion: string;
  acceptedVersion: string | null;
  acceptedAt: IsoDateTime | null;
  /** Set while the newest record is a withdrawal (DELETE /v1/me/health-data-consent). */
  withdrawnAt: IsoDateTime | null;
  required: boolean;
};
// DELETE /v1/me: one re-authentication proof. 403 `reauthentication_required` lists `methods`.
/** PUT /v1/me/avatar: raw JPEG, PNG or WebP bytes, at most 512 KiB. */
export type AvatarContentType = 'image/jpeg' | 'image/png' | 'image/webp';
export type AvatarResponse = { avatarUrl: string };

export type DeleteAccountRequest =
  { password: string } | { provider: OAuthProvider; idToken: string } | Record<string, never>;
export type ReauthMethod = 'password' | 'oauth' | 'recent_session';

// Partner: /v1/me/partner-invitations, /v1/me/partner-links (docs/api/partners.md)
export type PartnerPermission = 'cycle_summary' | 'prediction_summary' | 'daily_status';
export type PartnerInvitationStatus = 'pending' | 'accepted' | 'rejected' | 'revoked';
export type PartnerInvitation = {
  id: string;
  userAccountId: string;
  targetAccountId: string;
  permissions: PartnerPermission[];
  status: PartnerInvitationStatus;
  expiresAt: IsoDateTime;
  respondedAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  /** Names arrive with a later backend release. */
  senderDisplayName?: string | null;
  targetDisplayName?: string | null;
};
/** POST /v1/me/partner-invitations. The target must be an existing account with this email. */
export type CreatePartnerInvitationRequest = {
  targetIdentity: string;
  permissions: PartnerPermission[];
};
export type CreatedPartnerInvitation = PartnerInvitation & { inviteToken: string };
export type PartnerLink = {
  id: string;
  userAccountId: string;
  partnerAccountId: string;
  /** `user` owns the cycle data and chooses what is shared; `partner` follows along. */
  perspective: 'user' | 'partner';
  permissions: PartnerPermission[];
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  userDisplayName?: string | null;
  partnerDisplayName?: string | null;
};
export type ActivePartnerLink = { link: PartnerLink | null };
// GET /v1/me/partner-links/:id/dashboard?date=: only the parts the permissions allow are present.
export type PartnerDashboard = {
  link: PartnerLink;
  cycleSummary?: {
    totalBleedingDays: number;
    latestBleedingDate: LocalDate | null;
    latestBleedingLevel: BleedingLevel | null;
  };
  predictionSummary?: CyclePrediction | null;
  dailyStatus?: {
    localDate: LocalDate;
    hasLog: boolean;
    symptomCount: number;
    moodCount: number;
    painLevel: number | null;
    energyLevel: number | null;
  };
};
export type EmotionKey =
  | 'miss_you'
  | 'love_you'
  | 'thinking_of_you'
  | 'feeling_low'
  | 'wish_you_were_here'
  | 'support_you';
export type EmotionMessage = {
  id: string;
  linkId: string;
  senderAccountId: string;
  recipientAccountId: string;
  key: EmotionKey;
  createdAt: IsoDateTime;
  /** Set once the recipient opened the conversation (later backend release). */
  readAt?: IsoDateTime | null;
};
export type EmotionMessagesPage = {
  items: EmotionMessage[];
  nextCursor: string | null;
  unreadCount?: number;
};

/** GET /v1/dev/emails: development-only inbox (backend DEV_EMAIL_INBOX_ENABLED=true). */
export type DevEmailKind = 'email-verification' | 'password-reset';
export type DevEmail = {
  id: string;
  kind: DevEmailKind;
  to: string;
  subject: string;
  link: string;
  token: string;
  expiresAt: IsoDateTime;
  sentAt: IsoDateTime;
};
export type DevEmailsResponse = { emails: DevEmail[] };
