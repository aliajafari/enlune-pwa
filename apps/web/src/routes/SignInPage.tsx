import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, useReducedMotion } from 'motion/react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  commonErrorMessage,
  isApiError,
  messages,
  signInSchema,
  type SignInValues,
} from '@enlune/core';
import { Blobs, blobLayouts } from '@/components/Blobs';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { LogoMark } from '@/components/LogoMark';
import { TextField } from '@/components/TextField';
import { useSession } from '@/lib/session';
import styles from './SignInPage.module.css';

const NOTICES: Record<string, string> = {
  verified: 'Your email is confirmed. Sign in to continue.',
  'password-reset': 'Your password is updated. Sign in with the new one.',
};

/** "Welcome" in the design: email + password. */
export function SignInPage() {
  const { api, signIn } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const notice = NOTICES[params.get('notice') ?? ''];
  const reduce = useReducedMotion();
  const [problem, setProblem] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setProblem(null);
    try {
      const session = await api.auth.login({
        email: values.email.trim(),
        password: values.password,
      });
      await signIn(session);
    } catch (error) {
      if (isApiError(error) && error.code === 'email_not_verified') {
        const email = encodeURIComponent(values.email.trim());
        await navigate(`/check-email?email=${email}&resend=1`);
      } else if (
        isApiError(error) &&
        (error.code === 'invalid_authentication' || error.code === 'validation_failed')
      )
        setProblem(messages.wrongPassword);
      else setProblem(commonErrorMessage(error));
    }
  });

  const reveal = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.32, delay: i * 0.06, ease: [0.2, 0.8, 0.2, 1] as const },
        };

  return (
    <main className={styles.screen}>
      <Blobs layout={blobLayouts.welcome} />
      <motion.header className={styles.brand} {...reveal(0)}>
        <LogoMark size={76} />
        <h1 className={styles.logo}>Enlune</h1>
        <p className={styles.tagline}>Care in every phase</p>
      </motion.header>

      <motion.form className={styles.form} onSubmit={onSubmit} noValidate {...reveal(1)}>
        <TextField
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Password"
          password
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className={styles.forgot}>
          <Link to="/forgot-password" className={styles.link}>
            Forgot password?
          </Link>
        </div>
        {notice && !problem ? <FormAlert tone="success" message={notice} /> : null}
        {problem ? <FormAlert message={problem} /> : null}
        <Button type="submit" loading={isSubmitting}>
          Sign in
        </Button>
      </motion.form>

      <motion.p className={styles.footer} {...reveal(2)}>
        New here?{' '}
        <Link to="/sign-up" className={styles.link}>
          Create an account
        </Link>
      </motion.p>
    </main>
  );
}
