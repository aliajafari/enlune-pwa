import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  commonErrorMessage,
  fieldErrorsFrom,
  isApiError,
  messages,
  PASSWORD_MIN,
  resetPasswordSchema,
  type ResetPasswordValues,
} from '@enlune/core';
import { AuthScreen, useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { TextField } from '@/components/TextField';
import { useSession } from '@/lib/session';
import s from '@/components/AuthScreen.module.css';

function resetErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    // The backend answers an unknown reset token with `invalid_email_verification_token` (400).
    if (error.code === 'invalid_email_verification_token') return messages.resetInvalid;
    if (error.code === 'token_expired') return messages.resetExpired;
  }
  return commonErrorMessage(error);
}

/** Opened from the reset email (`/reset-password?token=...`): choose a new password. */
export function ResetPasswordPage() {
  const { api, status, signOut } = useSession();
  const navigate = useNavigate();
  const reveal = useReveal();
  const [params] = useSearchParams();
  const token = params.get('token');
  const [problem, setProblem] = useState<string | null>(token ? null : messages.resetInvalid);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    if (!token) return;
    setProblem(null);
    try {
      await api.auth.resetPassword({ token, password });
      // The backend revokes every session on reset, so drop any local one too.
      if (status === 'signedIn') await signOut();
      await navigate('/sign-in?notice=password-reset', { replace: true });
    } catch (error) {
      const fields = fieldErrorsFrom(error);
      if (fields.password) setError('password', { message: fields.password });
      else setProblem(resetErrorMessage(error));
    }
  });

  return (
    <AuthScreen backTo="/sign-in" backLabel="Back to sign in" testId="reset-password">
      <motion.header {...reveal(0)}>
        <h1 className={s.title}>Choose a new password</h1>
        <p className={s.subtitle}>
          Use at least {PASSWORD_MIN} characters. You&apos;ll be signed out on your other devices.
        </p>
      </motion.header>
      <motion.form className={s.form} onSubmit={onSubmit} noValidate {...reveal(1)}>
        <TextField
          label="New password"
          password
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField
          label="Confirm new password"
          password
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        {problem ? (
          <FormAlert message={problem}>
            <Link to="/forgot-password" replace className={s.link}>
              Request a new link
            </Link>
          </FormAlert>
        ) : null}
        <Button type="submit" loading={isSubmitting} disabled={!token}>
          Update password
        </Button>
      </motion.form>
    </AuthScreen>
  );
}
