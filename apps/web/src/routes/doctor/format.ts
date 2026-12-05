import {
  commonErrorMessage,
  isApiError,
  toLocalDate,
  type Consultation,
  type DoctorSummary,
} from '@enlune/core';
import { UnsupportedFileError } from '@/lib/chatFiles';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HOUR_MS = 60 * 60 * 1000;
/** Chat messages and files are deleted for both sides this long after the chat closes. */
export const CHAT_RETENTION_MS = 72 * HOUR_MS;

/** Doctors see the patient without a name: accepting never shares profile identity. */
export const PATIENT_LABEL = 'Patient';

/** First letter of the name, skipping a "Dr" title: "Dr. Mina" -> "M". */
export function initialOf(name: string): string {
  const clean = name.replace(/^dr\.?\s+/i, '').trim();
  return (clean[0] ?? '?').toUpperCase();
}

export type Tone = 'rose' | 'lavender' | 'mint' | 'peach';
const TONES: Tone[] = ['rose', 'lavender', 'mint', 'peach'];

/** A stable pastel per doctor, so the same person keeps the same colour everywhere. */
export function toneFor(id: string): Tone {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return TONES[Math.abs(hash) % TONES.length] ?? 'rose';
}

/** "8:15 AM" in the browser's time zone. */
export function formatTime(value: string): string {
  const date = new Date(value);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** "Oct 21", or "Oct 21, 2025" outside the current year. */
export function formatShortDate(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  const base = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return date.getFullYear() === now.getFullYear() ? base : `${base}, ${date.getFullYear()}`;
}

/** Day separator in a chat: Today, Yesterday or a short date. */
export function dayLabel(value: string, now: Date = new Date()): string {
  const day = toLocalDate(new Date(value));
  if (day === toLocalDate(now)) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (day === toLocalDate(yesterday)) return 'Yesterday';
  return formatShortDate(value, now);
}

/** When the chat history disappears: the backend's value, or closedAt + 72 h. */
export function purgeAt(consultation: Consultation): Date | null {
  if (consultation.chatPurgeAt) return new Date(consultation.chatPurgeAt);
  if (consultation.status !== 'closed' || !consultation.closedAt) return null;
  return new Date(new Date(consultation.closedAt).getTime() + CHAT_RETENTION_MS);
}

export function isPurged(consultation: Consultation, now: Date = new Date()): boolean {
  if (consultation.chatPurged) return true;
  const at = purgeAt(consultation);
  return at !== null && at.getTime() <= now.getTime();
}

/** "2 d 5 h", "3 h 12 m" or "45 m" until `until`; "less than a minute" at the end. */
export function formatCountdown(until: Date, now: Date = new Date()): string {
  const minutes = Math.floor((until.getTime() - now.getTime()) / 60_000);
  if (minutes < 1) return 'less than a minute';
  const days = Math.floor(minutes / (24 * 60));
  const hours = Math.floor((minutes % (24 * 60)) / 60);
  const rest = minutes % 60;
  if (days > 0) return `${days} d ${hours} h`;
  if (hours > 0) return `${hours} h ${rest} m`;
  return `${rest} m`;
}

/** "0:07", "1:30" for a voice note. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const STATUS_LABEL: Record<Consultation['status'], string> = {
  pending: 'Pending',
  accepted: 'Active',
  rejected: 'Declined',
  cancelled: 'Cancelled',
  closed: 'Closed',
};

export function consultationSubtitle(c: Consultation, viewer: 'user' | 'doctor' = 'user'): string {
  switch (c.status) {
    case 'pending':
      return viewer === 'user'
        ? 'Waiting for the doctor to accept'
        : `Requested ${formatShortDate(c.createdAt)}`;
    case 'accepted':
      return 'Active consultation';
    case 'closed':
      return c.closedAt ? `Closed ${formatShortDate(c.closedAt)}` : 'Closed';
    case 'rejected':
      return 'The doctor declined this request';
    case 'cancelled':
      return 'Request cancelled';
  }
}

export function formatAverage(average: number | null): string {
  return average === null ? '–' : average.toFixed(1);
}

export function stars(rating: number): string {
  const whole = Math.max(0, Math.min(5, rating));
  return '★'.repeat(whole) + '☆'.repeat(5 - whole);
}

export function ratingLine(doctor: DoctorSummary): string | null {
  const rating = doctor.rating;
  if (!rating || rating.count === 0) return null;
  return `★ ${formatAverage(rating.average)} · ${rating.count === 1 ? '1 review' : `${rating.count} reviews`}`;
}

export function requestErrorMessage(error: unknown): string {
  if (isApiError(error) && error.code === 'conflict') {
    return 'You already have an open consultation with this doctor.';
  }
  if (isApiError(error) && error.code === 'forbidden') {
    return 'This doctor is not taking requests right now.';
  }
  return commonErrorMessage(error);
}

export function chatErrorMessage(error: unknown): string {
  if (isApiError(error) && (error.code === 'bad_request' || error.code === 'forbidden')) {
    return 'This chat is not open for new messages.';
  }
  return commonErrorMessage(error);
}

export class AttachmentRejectedError extends Error {
  constructor(readonly code: string | null) {
    super('Attachment rejected');
  }
}

/** Upload failures: file checks run on the server, so the reason comes back as a status. */
export function uploadErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 413) return 'This file is larger than 10 MB.';
    if (error.status === 415 || error.code === 'validation_failed' || error.code === 'bad_request')
      return 'Only JPEG, PNG, PDF and voice notes can be sent.';
    if (error.status === 410) return 'The upload took too long. Try again.';
  }
  if (error instanceof AttachmentRejectedError) return 'This file did not pass the safety check.';
  if (error instanceof UnsupportedFileError)
    return 'Only photos (JPEG or PNG) and PDFs can be sent.';
  return commonErrorMessage(error);
}
