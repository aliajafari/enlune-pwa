import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  DeleteAccountRequest,
  Profile,
  UpdateNotificationPreferencesRequest,
  UpdateProfileRequest,
} from '@enlune/core';
import { downloadJson, prepareAvatar } from './media';
import { healthDataConsentKey, meContextKey } from './queries';
import { useSession } from './session';
import { subscriptionKey } from './tracking';

export const profileKey = ['me', 'profile'] as const;
export const sessionsKey = ['me', 'sessions'] as const;
export const notificationPrefsKey = ['me', 'notification-preferences'] as const;
/** Under ['cycle'] so logging a period refreshes it. */
export const cycleHistoryKey = ['cycle', 'history'] as const;

export function useProfile() {
  const { api, signedIn } = useSession();
  return useQuery({ queryKey: profileKey, queryFn: () => api.me.profile(), enabled: signedIn });
}

export function useUpdateProfile() {
  const { api } = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProfileRequest) => api.me.updateProfile(body),
    onSuccess: (profile) => {
      client.setQueryData(profileKey, profile);
      // Cycle lengths feed the prediction; the name and age live in the context.
      return Promise.all([
        client.invalidateQueries({ queryKey: meContextKey }),
        client.invalidateQueries({ queryKey: ['cycle'] }),
      ]);
    },
  });
}

export function useSubscription() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: subscriptionKey,
    queryFn: () => api.subscription.get(),
    enabled: signedIn,
  });
}

/** Signed-in devices, this one first. */
export function useSessions() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: sessionsKey,
    enabled: signedIn,
    queryFn: async () => {
      const { sessions } = await api.sessions.list();
      return sessions
        .filter((s) => s.active)
        .sort(
          (a, b) =>
            Number(b.current) - Number(a.current) || b.lastUsedAt.localeCompare(a.lastUsedAt),
        );
    },
  });
}

export function useRevokeSession() {
  const { api } = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.sessions.revoke(id),
    onSuccess: () => client.invalidateQueries({ queryKey: sessionsKey }),
  });
}

export function useNotificationPreferences() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: notificationPrefsKey,
    queryFn: () => api.notifications.preferences(),
    enabled: signedIn,
  });
}

export function useUpdateNotificationPreferences() {
  const { api } = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateNotificationPreferencesRequest) =>
      api.notifications.updatePreferences(body),
    onSuccess: (prefs) => client.setQueryData(notificationPrefsKey, prefs),
  });
}

export function useCycleHistory() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: cycleHistoryKey,
    queryFn: () => api.cycle.history(),
    enabled: signedIn,
  });
}

export function useDeleteAccount() {
  const { api, signOut } = useSession();
  return useMutation({
    mutationFn: async (body: DeleteAccountRequest) => {
      await api.me.deleteAccount(body);
      // Every session is gone server-side; signing out clears the local state and caches.
      await signOut();
    },
  });
}

/** On success the consent query says `required` and the gate shows the consent screen. */
export function useWithdrawConsent() {
  const { api } = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.me.withdrawHealthDataConsent(),
    onSuccess: (consent) => client.setQueryData(healthDataConsentKey, consent),
  });
}

/** GET /v1/me/export, saved as a JSON file. */
export function useExportData() {
  const { api } = useSession();
  return useMutation({
    mutationFn: async () => {
      const data = await api.me.export();
      downloadJson(`enlune-export-${data.exportedAt.slice(0, 10)}.json`, data);
    },
  });
}

/**
 * The signed-in user's photo as a data URL, or null. `avatarUrl` is an owner-only API path, so
 * the bytes are fetched with the access token (an <img> cannot send it). Kept in memory only.
 */
export function useAvatarUrl(): string | null {
  const { api } = useSession();
  const path = useProfile().data?.avatarUrl ?? null;
  const image = useQuery({
    queryKey: ['me', 'avatar', path],
    queryFn: async () => blobToDataUrl(await api.me.avatar(path as string)),
    enabled: path !== null,
    staleTime: Infinity,
  });
  return path ? (image.data ?? null) : null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Unreadable image'));
    reader.readAsDataURL(blob);
  });
}

export function useAvatarActions() {
  const { api } = useSession();
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: profileKey });
  return {
    change: useMutation({
      mutationFn: async (file: File) => {
        const photo = await prepareAvatar(file);
        const { avatarUrl } = await api.me.uploadAvatar(photo, 'image/jpeg');
        client.setQueryData<Profile>(profileKey, (p) => (p ? { ...p, avatarUrl } : p));
      },
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: () => api.me.removeAvatar(),
      onSuccess: () => {
        client.setQueryData<Profile>(profileKey, (p) => (p ? { ...p, avatarUrl: null } : p));
        return refresh();
      },
    }),
  };
}
