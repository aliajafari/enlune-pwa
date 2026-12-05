import {
  commonErrorMessage,
  fromLocalDate,
  isApiError,
  toLocalDate,
  type EmotionKey,
  type LocalDate,
  type PartnerPermission,
} from '@enlune/core';

/** The fixed feelings the backend accepts, with the design's emoji and labels. */
export const EMOTIONS: { key: EmotionKey; emoji: string; label: string }[] = [
  { key: 'miss_you', emoji: '🥺', label: 'Miss you' },
  { key: 'love_you', emoji: '❤️', label: 'Love you' },
  { key: 'thinking_of_you', emoji: '💭', label: 'Thinking of you' },
  { key: 'feeling_low', emoji: '😔', label: 'Feeling low' },
  { key: 'wish_you_were_here', emoji: '🫂', label: 'Wish you were here' },
  { key: 'support_you', emoji: '🤗', label: 'Here for you' },
];

export function emotionOf(key: EmotionKey) {
  return EMOTIONS.find((e) => e.key === key) ?? { key, emoji: '💗', label: 'A feeling' };
}

export const PERMISSIONS: { key: PartnerPermission; title: string; detail: string }[] = [
  {
    key: 'cycle_summary',
    title: 'Cycle summary',
    detail: 'Your latest period day and how heavy it was',
  },
  {
    key: 'prediction_summary',
    title: 'Next period prediction',
    detail: 'The estimated dates of your next period',
  },
  {
    key: 'daily_status',
    title: 'Daily status',
    detail: 'Pain, energy and how many symptoms you logged',
  },
];

export const DEFAULT_PERMISSIONS: PartnerPermission[] = ['cycle_summary', 'prediction_summary'];
export const PARTNER_FALLBACK = 'Your partner';

export function permissionTitles(keys: PartnerPermission[]) {
  return PERMISSIONS.filter((p) => keys.includes(p.key)).map((p) => p.title);
}

export const PAYMENT_REQUIRED = 402;

export function isPaymentRequired(error: unknown) {
  return isApiError(error) && error.status === PAYMENT_REQUIRED;
}

export function inviteErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    // The backend answers unknown emails and self-invites with the same 403 on purpose.
    if (error.status === 403 || error.code === 'validation_failed') {
      return "We couldn't invite this email. Check it belongs to someone else's Enlune account.";
    }
    if (error.status === 409) return 'One of you already has a partner or a pending invite.';
    if (isPaymentRequired(error)) return 'Inviting a partner is part of Enlune Plus.';
  }
  return commonErrorMessage(error);
}

export function feelingErrorMessage(error: unknown): string {
  if (isApiError(error) && error.code === 'rate_limited') {
    return "That's a lot of love! Wait a few minutes before sending more.";
  }
  if (isPaymentRequired(error)) return 'Feelings are paused until Enlune Plus is active again.';
  return commonErrorMessage(error);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Oct 21". */
export function shortDay(value: LocalDate): string {
  const d = fromLocalDate(value);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Oct 21 – Oct 25", or a single day when the range is one day. */
export function dayRange(start: LocalDate, end: LocalDate): string {
  return start === end ? shortDay(start) : `${shortDay(start)} – ${shortDay(end)}`;
}

/** "Oct 21" for a timestamp, with the year when it is not this year. */
export function shortDate(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  const base = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base}, ${d.getFullYear()}`;
}

/** Day separator in the feelings list: Today, Yesterday or a short date. */
export function dayLabel(iso: string, now: Date = new Date()): string {
  const day = toLocalDate(new Date(iso));
  if (day === toLocalDate(now)) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (day === toLocalDate(yesterday)) return 'Yesterday';
  return shortDate(iso, now);
}

/** "9:05 PM". */
export function clock(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
