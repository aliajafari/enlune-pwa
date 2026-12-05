import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useQueryClient } from '@tanstack/react-query';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { commonErrorMessage, isApiError, messages } from '@enlune/core';
import { AuthScreen, useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { MailIcon } from '@/components/icons';
import { meContextKey } from '@/lib/queries';
import { useSession } from '@/lib/session';
import s from '@/components/AuthScreen.module.css';

function verifyErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === 'invalid_email_verification_token') return messages.verifyInvalid;
    if (error.code === 'token_expired') return messages.verifyExpired;
  }
  return commonErrorMessage(error);
}

/**
 * Opened from the confirmation email (`/verify-email?token=...`). Confirms the email, then
 * continues: signed-in users into the app, signed-out users to Sign in.
 */
export function VerifyEmailPage() {
  const { api, status } = useSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const reveal = useReveal();
  const [params] = useSearchParams();
  const token = params.get('token');
  const [result, setResult] = useState<'pending' | 'verified' | { error: string }>(
    token ? 'pending' : { error: messages.verifyInvalid },
  );
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    api.auth
      .verifyEmail({ token })
      .then(() => setResult('verified'))
      .catch((error: unknown) => setResult({ error: verifyErrorMessage(error) }));
  }, [api, token]);

  useEffect(() => {
    if (result === 'verified' && status === 'signedIn') {
      void queryClient.invalidateQueries({ queryKey: meContextKey });
    }
  }, [result, status, queryClient]);

  if (result === 'verified' && status !== 'restoring') {
    return <Navigate to={status === 'signedIn' ? '/' : '/sign-in?notice=verified'} replace />;
  }
  const failed = typeof result === 'object' ? result.error : null;

  return (
    <AuthScreen centered testId="verify-email">
      <motion.div className={s.icon} {...reveal(0)}>
        <MailIcon size={44} />
      </motion.div>
      <motion.h1 className={s.title} {...reveal(1)}>
        {failed ? 'Link not valid' : 'Confirming your email'}
      </motion.h1>
      {failed ? (
        <>
          <p role="alert" className={s.body}>
            {failed} Sign in and we can send you a new one.
          </p>
          <div className={s.spacer} />
          <div className={s.stretch}>
            <Button
              onClick={() =>
                void navigate(status === 'signedIn' ? '/' : '/sign-in', { replace: true })
              }
            >
              {status === 'signedIn' ? 'Continue' : 'Go to sign in'}
            </Button>
          </div>
        </>
      ) : (
        <p className={s.body} role="status">
          One moment…
        </p>
      )}
    </AuthScreen>
  );
}
