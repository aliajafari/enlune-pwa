import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import { Link, useSearchParams } from 'react-router';
import {
  commonErrorMessage,
  fieldErrorsFrom,
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from '@enlune/core';
import { AuthScreen, useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { TextField } from '@/components/TextField';
import { useSession } from '@/lib/session';
import s from '@/components/AuthScreen.module.css';

/** Request a password reset link. */
export function ForgotPasswordPage() {
  const { api } = useSession();
  const reveal = useReveal();
  const [params] = useSearchParams();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    defaultValues: { email: params.get('email') ?? '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setProblem(null);
    try {
      await api.auth.requestPasswordReset({ email: email.trim() });
      setSentTo(email.trim());
    } catch (error) {
      const fields = fieldErrorsFrom(error);
      if (fields.email) setError('email', { message: fields.email });
      else setProblem(commonErrorMessage(error));
    }
  });

  return (
    <AuthScreen backTo="/sign-in" backLabel="Back to sign in" testId="forgot-password">
      <motion.header {...reveal(0)}>
        <h1 className={s.title}>Forgot your password?</h1>
        <p className={s.subtitle}>
          Enter the email you signed up with and we&apos;ll send you a link to choose a new one.
        </p>
      </motion.header>
      <motion.form className={s.form} onSubmit={onSubmit} noValidate {...reveal(1)}>
        <TextField
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register('email')}
        />
        {sentTo ? (
          <FormAlert
            tone="success"
            message={`If an account exists for ${sentTo}, we sent a link to reset your password.`}
          />
        ) : null}
        {problem ? <FormAlert message={problem} /> : null}
        <Button type="submit" loading={isSubmitting}>
          {sentTo ? 'Send again' : 'Send reset link'}
        </Button>
      </motion.form>
      <div className={s.spacer} />
      <motion.p className={s.footer} {...reveal(2)}>
        Remembered it?{' '}
        <Link to="/sign-in" replace className={s.link}>
          Sign in
        </Link>
      </motion.p>
    </AuthScreen>
  );
}
