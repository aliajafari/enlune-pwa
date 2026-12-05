import { useRef, useState } from 'react';
import { commonErrorMessage, isApiError } from '@enlune/core';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { Sheet } from '@/components/Sheet';
import { useAvatarActions, useAvatarUrl } from '@/lib/account';
import styles from './me.module.css';
import a from './avatar.module.css';

export function avatarErrorMessage(error: unknown): string {
  if (isApiError(error) && error.status === 413) return 'This photo is too large. Try another.';
  if (isApiError(error) && error.status === 415) return 'Use a JPEG, PNG or WebP photo.';
  if (!isApiError(error)) return 'This photo could not be read. Try another.';
  return commonErrorMessage(error);
}

/** Edit profile header: the photo with "Change photo" (choose a file, or remove). */
export function AvatarPicker({ name }: { name: string }) {
  const src = useAvatarUrl();
  const { change, remove } = useAvatarActions();
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const busy = change.isPending || remove.isPending;

  const run = async (action: () => Promise<unknown>) => {
    setOpen(false);
    setProblem(null);
    try {
      await action();
    } catch (error) {
      setProblem(avatarErrorMessage(error));
    }
  };

  return (
    <div className={a.wrap}>
      <button
        type="button"
        className={a.photo}
        aria-label="Change photo"
        aria-busy={busy || undefined}
        disabled={busy}
        onClick={() => setOpen(true)}
      >
        <Avatar name={name} src={src} size={112} />
        <span className={a.badge} aria-hidden="true">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
        </span>
      </button>
      <span className={a.caption}>{busy ? 'Saving photo…' : 'Change photo'}</span>
      {problem ? <FormAlert message={problem} /> : null}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="visually-hidden"
        tabIndex={-1}
        aria-label="Photo file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void run(() => change.mutateAsync(file));
        }}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="Profile photo">
        <div className={styles.sheetBody}>
          <Button
            variant="outline"
            onClick={() => {
              setOpen(false);
              input.current?.click();
            }}
          >
            Choose a photo
          </Button>
          {src ? (
            <button
              type="button"
              className={styles.textButton}
              onClick={() => void run(() => remove.mutateAsync())}
            >
              Remove photo
            </button>
          ) : null}
          <p className={`${styles.note} ${a.center}`}>Only you see your photo.</p>
        </div>
      </Sheet>
    </div>
  );
}
