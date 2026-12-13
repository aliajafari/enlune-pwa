import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NotificationItem } from '@enlune/core';
import { useSession } from './session';

export const inboxKey = ['me', 'notifications'] as const;
export const unreadKey = ['me', 'notifications', 'unread'] as const;

/** Unread count for the bell; refreshed every minute while a screen shows it. */
export function useUnreadCount() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: unreadKey,
    queryFn: () => api.notifications.unreadCount(),
    enabled: signedIn,
    refetchInterval: 60_000,
  });
}

/** Inbox pages, newest first. */
export function useInbox() {
  const { api, signedIn } = useSession();
  return useInfiniteQuery({
    queryKey: inboxKey,
    queryFn: ({ pageParam }) => api.notifications.inbox(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: signedIn,
  });
}

export function useMarkRead() {
  const { api } = useSession();
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: inboxKey });
  return {
    one: useMutation({
      mutationFn: (id: string) => api.notifications.markRead(id),
      onSettled: refresh,
    }),
    all: useMutation({ mutationFn: () => api.notifications.markAllRead(), onSettled: refresh }),
  };
}

/**
 * What each inbox item says. The backend stores only a template key (push text stays generic so
 * nothing sensitive shows on a lock screen); the wording lives in the signed-in app, same as mobile.
 */
const TITLES: Record<string, string> = {
  miss_you: 'Your partner misses you',
  love_you: 'Your partner sent you love',
  thinking_of_you: 'Your partner is thinking of you',
  feeling_low: 'Your partner is feeling low',
  wish_you_were_here: 'Your partner wishes you were here',
  support_you: 'Your partner is here for you',
  consultation_requested: 'New consultation request',
  consultation_accepted: 'Your doctor accepted your request',
  consultation_rejected: 'Your doctor declined your request',
  consultation_cancelled: 'A consultation was cancelled',
  consultation_closed: 'A consultation was closed',
  consultation_message_received: 'New message in your consultation',
  period_due_soon: 'Your period may start in about 2 days',
};

export function notificationTitle(item: Pick<NotificationItem, 'templateKey' | 'category'>) {
  return (
    TITLES[item.templateKey] ??
    (item.category === 'partner_emotion_message' ? 'Message from your partner' : 'New update')
  );
}

/** "Just now", "5 min ago", "3 h ago", "Yesterday" or "Oct 21". */
export function timeAgo(value: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  if (hours < 48) return 'Yesterday';
  const date = new Date(value);
  const month = date.toLocaleString('en-US', { month: 'short' });
  return `${month} ${date.getDate()}`;
}
