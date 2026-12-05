import type { ApiClient } from './client';
import type {
  CycleHistory,
  RecommendationsResponse,
  AvatarContentType,
  AvatarResponse,
  ActivePartnerLink,
  CreatePartnerInvitationRequest,
  CreatedPartnerInvitation,
  EmotionKey,
  EmotionMessage,
  EmotionMessagesPage,
  PartnerDashboard,
  PartnerInvitation,
  PartnerLink,
  PartnerPermission,
  DataExport,
  HealthDataConsent,
  DeleteAccountRequest,
  NotificationPreferences,
  NotificationsPage,
  NotificationUnreadCount,
  PushDevice,
  RegisterPushDeviceRequest,
  SessionsResponse,
  UpdateNotificationPreferencesRequest,
  Attachment,
  AttachmentDownload,
  AttachmentUpload,
  BleedingDay,
  Consultation,
  ConsultationMessagesPage,
  CreateAttachmentRequest,
  DoctorSummary,
  OwnDoctorProfile,
  UpdateOwnDoctorProfileRequest,
  SendMessageRequest,
  ConsultationMessage,
  CalendarSummary,
  CyclePrediction,
  DailyLog,
  DevEmailsResponse,
  EmailRequest,
  EmailVerificationRequestResponse,
  LoginRequest,
  LoginResponse,
  LocalDate,
  MeContext,
  OAuthProvider,
  OAuthRequest,
  OAuthResponse,
  PasswordRecoveryRequestResponse,
  Period,
  Profile,
  DoctorReview,
  DoctorReviewsPage,
  FaqList,
  IsoDateTime,
  SubmitReviewRequest,
  Subscription,
  SubscriptionPlan,
  RegisterRequest,
  RegisterResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  UpdateProfileRequest,
  UpsertDailyLogRequest,
  UpsertBleedingDayRequest,
  VerifyEmailRequest,
  VerifyEmailResponse,
} from './types';

const enc = encodeURIComponent;

/** Typed wrappers over the backend routes used by the app. */
export function createEndpoints(client: ApiClient) {
  const post = <T>(path: string, body: unknown, auth = false) =>
    client.request<T>(path, { method: 'POST', body, auth });

  return {
    auth: {
      register: (body: RegisterRequest) => post<RegisterResponse>('/v1/auth/register', body),
      login: (body: LoginRequest) => post<LoginResponse>('/v1/auth/login', body),
      oauth: (provider: OAuthProvider, body: OAuthRequest) =>
        post<OAuthResponse>(`/v1/auth/oauth/${provider}`, body),
      requestEmailVerification: (body: EmailRequest) =>
        post<EmailVerificationRequestResponse>('/v1/auth/email-verification/request', body),
      verifyEmail: (body: VerifyEmailRequest) =>
        post<VerifyEmailResponse>('/v1/auth/email-verification/verify', body),
      requestPasswordReset: (body: EmailRequest) =>
        post<PasswordRecoveryRequestResponse>('/v1/auth/password-recovery/request', body),
      resetPassword: (body: ResetPasswordRequest) =>
        post<ResetPasswordResponse>('/v1/auth/password-recovery/reset', body),
    },
    me: {
      context: () => client.request<MeContext>('/v1/me/context'),
      profile: () => client.request<Profile>('/v1/me/profile'),
      updateProfile: (body: UpdateProfileRequest) =>
        client.request<Profile>('/v1/me/profile', { method: 'PATCH', body }),
      export: () => client.request<DataExport>('/v1/me/export'),
      healthDataConsent: () => client.request<HealthDataConsent>('/v1/me/health-data-consent'),
      giveHealthDataConsent: (version: string) =>
        client.request<HealthDataConsent>('/v1/me/health-data-consent', {
          method: 'POST',
          body: { version },
        }),
      /** Withdraws consent: health routes answer 403 until the user consents again. */
      withdrawHealthDataConsent: () =>
        client.request<HealthDataConsent>('/v1/me/health-data-consent', { method: 'DELETE' }),
      /** Permanent. 403 ApiError with code `reauthentication_required` when the proof is wrong. */
      deleteAccount: (body: DeleteAccountRequest) =>
        client.request<void>('/v1/me', { method: 'DELETE', body }),
      /** 413 over 512 KiB, 415 for a wrong or mismatched type. */
      uploadAvatar: (data: Blob, contentType: AvatarContentType) =>
        client.request<AvatarResponse>('/v1/me/avatar', {
          method: 'PUT',
          raw: { data, contentType },
        }),
      removeAvatar: () => client.request<void>('/v1/me/avatar', { method: 'DELETE' }),
      /** The photo bytes at a profile `avatarUrl` (owner-only, so it is fetched with the token). */
      avatar: (path: string) => client.request<Blob>(path, { responseType: 'blob' }),
    },
    sessions: {
      list: () => client.request<SessionsResponse>('/v1/auth/sessions'),
      revoke: (id: string) =>
        client.request<void>(`/v1/auth/sessions/${enc(id)}`, { method: 'DELETE' }),
      revokeAll: () => post<void>('/v1/auth/logout-all', undefined, true),
      /** Labels the current session with this device ("Pixel 8 · Android 15"). */
      nameCurrent: (deviceName: string) =>
        client.request<{ deviceName: string | null }>('/v1/auth/sessions/current', {
          method: 'PATCH',
          body: { deviceName },
        }),
    },
    notifications: {
      preferences: () => client.request<NotificationPreferences>('/v1/me/notification-preferences'),
      updatePreferences: (body: UpdateNotificationPreferencesRequest) =>
        client.request<NotificationPreferences>('/v1/me/notification-preferences', {
          method: 'PATCH',
          body,
        }),
      inbox: (cursor?: string) =>
        client.request<NotificationsPage>(
          `/v1/me/notifications?limit=30${cursor ? `&cursor=${enc(cursor)}` : ''}`,
        ),
      unreadCount: () =>
        client.request<NotificationUnreadCount>('/v1/me/notifications/unread-count'),
      markRead: (id: string) =>
        post<{ read: true }>(`/v1/me/notifications/${enc(id)}/read`, undefined, true),
      markAllRead: () => post<{ read: true }>('/v1/me/notifications/read-all', undefined, true),
      registerDevice: (body: RegisterPushDeviceRequest) =>
        post<PushDevice>('/v1/me/push-devices', body, true),
      /** VAPID public key for web push; 404 ApiError while web push is off on the server. */
      webPushKey: () =>
        client.request<{ publicKey: string }>('/v1/me/push-devices/web-push-key'),
      removeDevice: (installationId: string) =>
        client.request<void>(`/v1/me/push-devices/${enc(installationId)}`, { method: 'DELETE' }),
    },
    /** Development only: the backend answers 404 unless its dev email inbox is enabled. */
    dev: {
      emails: (query: { to: string; limit?: number }) =>
        client.request<DevEmailsResponse>(
          `/v1/dev/emails?to=${encodeURIComponent(query.to)}&limit=${query.limit ?? 20}`,
          { auth: false },
        ),
    },
    cycle: {
      upsertBleedingDay: (date: LocalDate, body: UpsertBleedingDayRequest) =>
        client.request<BleedingDay>(`/v1/me/cycle/bleeding-days/${encodeURIComponent(date)}`, {
          method: 'PUT',
          body,
        }),
      deleteBleedingDay: (date: LocalDate) =>
        client.request<void>(`/v1/me/cycle/bleeding-days/${encodeURIComponent(date)}`, {
          method: 'DELETE',
        }),
      periods: () => client.request<Period[]>('/v1/me/cycles'),
      history: () => client.request<CycleHistory>('/v1/me/cycles/history'),
      /** Rejects with a 404 ApiError until the first period is logged. */
      prediction: () => client.request<CyclePrediction>('/v1/me/predictions/cycle'),
    },
    recommendations: {
      forDate: (date: LocalDate) =>
        client.request<RecommendationsResponse>(
          `/v1/me/recommendations?date=${encodeURIComponent(date)}`,
        ),
    },
    reviews: {
      submit: (consultationId: string, body: SubmitReviewRequest) =>
        post<DoctorReview>(
          `/v1/me/consultations/${encodeURIComponent(consultationId)}/review`,
          body,
          true,
        ),
      /** Rejects with a 404 ApiError until the patient has rated the consultation. */
      mine: (consultationId: string) =>
        client.request<DoctorReview>(
          `/v1/me/consultations/${encodeURIComponent(consultationId)}/review`,
        ),
      forDoctor: (doctorId: string, before?: IsoDateTime | null) =>
        client.request<DoctorReviewsPage>(
          `/v1/doctors/${encodeURIComponent(doctorId)}/reviews${
            before ? `?before=${encodeURIComponent(before)}` : ''
          }`,
        ),
    },
    doctors: {
      list: () => client.request<DoctorSummary[]>('/v1/doctors'),
      /** The signed-in doctor's own profile (404 ApiError without one). */
      mine: () => client.request<OwnDoctorProfile>('/v1/doctor/profile'),
      updateMine: (body: UpdateOwnDoctorProfileRequest) =>
        client.request<OwnDoctorProfile>('/v1/doctor/profile', { method: 'PATCH', body }),
    },
    consultations: {
      /** 409 ApiError while a pending or active consultation with this doctor exists. */
      request: (doctorId: string) => post<Consultation>('/v1/me/consultations', { doctorId }, true),
      mine: () => client.request<Consultation[]>('/v1/me/consultations'),
      /** Pending and active requests addressed to the signed-in verified doctor. */
      inbox: () => client.request<Consultation[]>('/v1/doctor/consultations'),
      get: (id: string) => client.request<Consultation>(`/v1/consultations/${enc(id)}`),
      cancel: (id: string) =>
        post<Consultation>(`/v1/me/consultations/${enc(id)}/cancel`, {}, true),
      close: (id: string, as: 'user' | 'doctor') =>
        post<Consultation>(
          as === 'doctor'
            ? `/v1/doctor/consultations/${enc(id)}/close`
            : `/v1/me/consultations/${enc(id)}/close`,
          {},
          true,
        ),
      accept: (id: string) =>
        post<Consultation>(`/v1/doctor/consultations/${enc(id)}/accept`, {}, true),
      reject: (id: string) =>
        post<Consultation>(`/v1/doctor/consultations/${enc(id)}/reject`, {}, true),
      /** Newest first. */
      messages: (id: string, cursor?: string | null) =>
        client.request<ConsultationMessagesPage>(
          `/v1/consultations/${enc(id)}/messages?limit=30${cursor ? `&cursor=${enc(cursor)}` : ''}`,
        ),
      send: (id: string, body: SendMessageRequest) =>
        post<ConsultationMessage>(`/v1/consultations/${enc(id)}/messages`, body, true),
      markRead: (id: string) =>
        post<void>(`/v1/consultations/${enc(id)}/messages/read`, undefined, true),
    },
    attachments: {
      create: (consultationId: string, body: CreateAttachmentRequest) =>
        post<AttachmentUpload>(`/v1/consultations/${enc(consultationId)}/attachments`, body, true),
      complete: (consultationId: string, attachmentId: string) =>
        post<void>(
          `/v1/consultations/${enc(consultationId)}/attachments/${enc(attachmentId)}/complete`,
          undefined,
          true,
        ),
      get: (consultationId: string, attachmentId: string) =>
        client.request<Attachment>(
          `/v1/consultations/${enc(consultationId)}/attachments/${enc(attachmentId)}`,
        ),
      download: (consultationId: string, attachmentId: string, variant: 'primary' | 'thumbnail') =>
        client.request<AttachmentDownload>(
          `/v1/consultations/${enc(consultationId)}/attachments/${enc(attachmentId)}/download?variant=${variant}`,
        ),
    },
    partner: {
      invite: (body: CreatePartnerInvitationRequest) =>
        post<CreatedPartnerInvitation>('/v1/me/partner-invitations', body, true),
      invitations: (direction: 'sent' | 'received') =>
        client.request<PartnerInvitation[]>(`/v1/me/partner-invitations?direction=${direction}`),
      accept: (id: string) =>
        post<unknown>(`/v1/me/partner-invitations/${enc(id)}/accept`, undefined, true),
      reject: (id: string) =>
        post<unknown>(`/v1/me/partner-invitations/${enc(id)}/reject`, undefined, true),
      /** Withdraws a pending invitation the caller sent. */
      revokeInvitation: (id: string) =>
        client.request<void>(`/v1/me/partner-invitations/${enc(id)}`, { method: 'DELETE' }),
      activeLink: () => client.request<ActivePartnerLink>('/v1/me/partner-links/active'),
      updatePermissions: (linkId: string, permissions: PartnerPermission[]) =>
        client.request<PartnerLink>(`/v1/me/partner-links/${enc(linkId)}/permissions`, {
          method: 'PATCH',
          body: { permissions },
        }),
      unlink: (linkId: string) =>
        client.request<void>(`/v1/me/partner-links/${enc(linkId)}`, { method: 'DELETE' }),
      dashboard: (linkId: string, date: LocalDate) =>
        client.request<PartnerDashboard>(
          `/v1/me/partner-links/${enc(linkId)}/dashboard?date=${date}`,
        ),
      /** Newest first. */
      messages: (linkId: string, cursor?: string | null) =>
        client.request<EmotionMessagesPage>(
          `/v1/me/partner-links/${enc(linkId)}/emotion-messages?limit=30${
            cursor ? `&cursor=${enc(cursor)}` : ''
          }`,
        ),
      /** 429 after five in ten minutes. */
      send: (linkId: string, key: EmotionKey) =>
        post<EmotionMessage>(`/v1/me/partner-links/${enc(linkId)}/emotion-messages`, { key }, true),
      markRead: (linkId: string) =>
        post<unknown>(`/v1/me/partner-links/${enc(linkId)}/emotion-messages/read`, undefined, true),
    },
    faq: {
      /** Best matches first; every entry when `query` is empty. */
      search: (query?: string) =>
        client.request<FaqList>(`/v1/me/faq${query ? `?q=${encodeURIComponent(query)}` : ''}`),
    },
    subscription: {
      get: () => client.request<Subscription>('/v1/me/subscription'),
      /** Stands in for the store purchase; the backend answers 404 unless simulation is on. */
      simulatePurchase: (plan: SubscriptionPlan) =>
        post<Subscription>('/v1/me/subscription/simulate-purchase', { plan }, true),
      /** The one 3-day trial per account; 409 once used, 404 unless simulation is on. */
      startTrial: (plan: SubscriptionPlan) =>
        post<Subscription>('/v1/me/subscription/start-trial', { plan }, true),
      /** Simulated plans only; 409 for a store plan (cancel it in the store). */
      cancel: () => post<Subscription>('/v1/me/subscription/cancel', {}, true),
      /** Re-reads store purchases from RevenueCat; 404 unless the backend has RevenueCat keys. */
      sync: () => post<Subscription>('/v1/me/subscription/sync', {}, true),
    },
    dailyLogs: {
      calendar: (from: LocalDate, to: LocalDate) =>
        client.request<CalendarSummary>(`/v1/me/daily-logs?from=${from}&to=${to}`),
      /** Rejects with a 404 ApiError when the day has no log. */
      get: (date: LocalDate) =>
        client.request<DailyLog>(`/v1/me/daily-logs/${encodeURIComponent(date)}`),
      upsert: (date: LocalDate, body: UpsertDailyLogRequest) =>
        client.request<DailyLog>(`/v1/me/daily-logs/${encodeURIComponent(date)}`, {
          method: 'PUT',
          body,
        }),
      remove: (date: LocalDate) =>
        client.request<void>(`/v1/me/daily-logs/${encodeURIComponent(date)}`, {
          method: 'DELETE',
        }),
    },
  };
}

export type Endpoints = ReturnType<typeof createEndpoints>;
