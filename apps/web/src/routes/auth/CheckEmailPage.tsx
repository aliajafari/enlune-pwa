import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Link, useSearchParams } from 'react-router';
import { commonErrorMessage } from '@enlune/core';
import { AuthScreen, useReveal } from '@/components/AuthScreen';
import { FormAlert } from '@/components/FormAlert';
import { MailIcon } from '@/components/icons';
import { useSession } from '@/lib/session';
import s from '@/components/AuthScreen.module.css';

/** Seconds before "Resend link" can be used again. */
export const RESEND_COOLDOWN_SECONDS = 30;

/** After sign-up (or an unverified sign-in): confirm the email, resend the link. */
export function CheckEmailPage() {
  const { api } = useSession();
  const reveal = useReveal();
  const [params] = useSearchParams();
  const email = params.get('email') ?? '';
  const [status, setStatus] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [coolingDown, setCoolingDown] = useState(false);
  const autoSent = useRef(false);

  const resend = useCallback(async () => {
    if (!email) return;
    setSending(true);
    setStatus(null);
    try {
      await api.auth.requestEmailVerification({ email });
      setStatus({ tone: 'success', message: `We sent a new link to ${email}.` });
      setCoolingDown(true);
    } catch (error) {
      setStatus({ tone: 'error', message: commonErrorMessage(error) });
    } finally {
      setSending(false);
    }
  }, [api, email]);

  useEffect(() => {
    if (!coolingDown) return;
    const timer = setTimeout(() => setCoolingDown(false), RESEND_COOLDOWN_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [coolingDown]);

  // Coming from an unverified sign-in: send a fresh link right away.
  useEffect(() => {
    if (params.get('resend') === '1' && !autoSent.current) {
      autoSent.current = true;
      void resend();
    }
  }, [params, resend]);

  return (
    <AuthScreen backTo="/sign-in" backLabel="Back to sign in" centered testId="check-email">
      <motion.div className={s.icon} {...reveal(0)}>
        <MailIcon size={44} />
      </motion.div>
      <motion.h1 className={s.title} {...reveal(1)}>
        Check your email
      </motion.h1>
      <motion.p className={s.body} {...reveal(2)}>
        We sent a link to {email ? <strong className={s.strong}>{email}</strong> : 'your email'}.
        <br />
        Open it to confirm your account.
      </motion.p>
      <div className={s.spacer} />
      {status ? (
        <div className={s.stretch}>
          <FormAlert tone={status.tone} message={status.message} />
        </div>
      ) : null}
      <button
        type="button"
        className={s.textButton}
        disabled={!email || coolingDown || sending}
        aria-busy={sending || undefined}
        onClick={() => void resend()}
      >
        {coolingDown ? 'Link sent' : sending ? 'Sending…' : 'Resend link'}
      </button>
      <p className={s.footer}>
        Wrong email?{' '}
        <Link to="/sign-up" replace className={s.link}>
          Change it
        </Link>
      </p>
    </AuthScreen>
  );
}
