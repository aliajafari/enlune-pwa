import { useState } from 'react';
import { commonErrorMessage, isApiError } from '@enlune/core';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { legalUrl } from '@/components/LegalLinks';
import { Sheet } from '@/components/Sheet';
import { TextField } from '@/components/TextField';
import { useDeleteAccount } from '@/lib/account';
import styles from './me.module.css';

export const CONFIRM_WORD = 'DELETE';

export function deleteErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 403) return 'That password is not right.';
    if (error.status === 409) return 'This account cannot be deleted right now. Contact support.';
  }
  return commonErrorMessage(error);
}

/**
 * Account deletion: type DELETE and confirm with the password (the backend needs proof so a stolen
 * session cannot delete an account). Accounts that only use Google or Apple confirm in the mobile
 * app for now. The backend closes and hides the account.
 */
export function DeleteAccountSheet({
  open,
  onClose,
  onExport,
  exporting,
}: {
  open: boolean;
  onClose: () => void;
  onExport: () => void;
  exporting: boolean;
}) {
  const remove = useDeleteAccount();
  const [word, setWord] = useState('');
  const [password, setPassword] = useState('');
  const confirmed = word.trim().toUpperCase() === CONFIRM_WORD;
  const close = () => {
    setWord('');
    setPassword('');
    remove.reset();
    onClose();
  };
  return (
    <Sheet open={open} onClose={close} title="Delete your account?">
      <form
        className={styles.sheetBody}
        onSubmit={(e) => {
          e.preventDefault();
          if (confirmed && password) remove.mutate({ password });
        }}
      >
        <p className={styles.lead}>
          Your account closes at once: you&apos;re signed out everywhere, and nobody, including your
          partner and doctors, can see your cycle history, logs, notes or chats any more. Your
          anonymous doctor reviews stay published. This can&apos;t be undone.
        </p>
        <div className={styles.links}>
          <button type="button" className={styles.link} onClick={onExport}>
            {exporting ? 'Preparing your data…' : 'Download a copy of my data first'}
          </button>
          <a
            className={styles.link}
            href={legalUrl('delete-account')}
            target="_blank"
            rel="noopener noreferrer"
          >
            How deletion and data erasure work
          </a>
        </div>
        {remove.isError ? <FormAlert message={deleteErrorMessage(remove.error)} /> : null}
        <TextField
          label={`Type ${CONFIRM_WORD} to confirm`}
          placeholder={CONFIRM_WORD}
          autoCapitalize="characters"
          autoComplete="off"
          value={word}
          onChange={(e) => setWord(e.target.value)}
        />
        <TextField
          label="Your password"
          password
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button
          type="submit"
          variant="danger"
          disabled={!confirmed || password.length === 0}
          loading={remove.isPending}
        >
          Delete account
        </Button>
        <p className={styles.note}>
          Signed up with Google or Apple and have no password? Delete your account from Me in the
          Enlune app.
        </p>
        <button type="button" className={styles.textButton} onClick={close}>
          Cancel
        </button>
      </form>
    </Sheet>
  );
}
