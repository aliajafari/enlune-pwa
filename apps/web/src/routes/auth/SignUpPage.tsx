import { useState } from 'react';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router';
import {
  commonErrorMessage,
  fieldErrorsFrom,
  isApiError,
  messages,
  PASSWORD_MIN,
  signUpSchema,
  type SignUpValues,
} from '@enlune/core';
import { AuthScreen, useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { FormAlert } from '@/components/FormAlert';
import { CheckIcon } from '@/components/icons';
import { LegalLinks } from '@/components/LegalLinks';
import { TextField } from '@/components/TextField';
import { useSession } from '@/lib/session';
import s from '@/components/AuthScreen.module.css';

/** "Create your account": name, email, password and the Terms checkbox. */
export function SignUpPage() {
  const { api, signIn } = useSession();
  const navigate = useNavigate();
  const reveal = useReveal();
  const [problem, setProblem] = useState<string | null>(null);
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', password: '', acceptTerms: false },
  });
  const password = useWatch({ control, name: 'password' });
  const longEnough = password.length >= PASSWORD_MIN;

  const onSubmit = handleSubmit(async (values) => {
    setProblem(null);
    const email = values.email.trim();
    try {
      const result = await api.auth.register({
        name: values.name.trim(),
        email,
        password: values.password,
      });
      if (result.emailVerificationRequired) {
        await navigate(`/check-email?email=${encodeURIComponent(email)}`);
      } else {
        await signIn(result);
      }
    } catch (error) {
      if (isApiError(error) && error.code === 'email_already_registered') {
        setError('email', { message: messages.emailTaken });
        return;
      }
      const fields = fieldErrorsFrom(error);
      const names = Object.keys(fields) as (keyof SignUpValues)[];
      if (names.length > 0) {
        names.forEach((name) => setError(name, { message: fields[name] }));
        return;
      }
      setProblem(commonErrorMessage(error));
    }
  });

  return (
    <AuthScreen backTo="/sign-in" backLabel="Back to sign in" testId="sign-up">
      <motion.header {...reveal(0)}>
        <h1 className={s.title}>Create your account</h1>
        <p className={s.subtitle}>Your cycle, your data. Private by default.</p>
      </motion.header>
      <motion.form className={s.form} onSubmit={onSubmit} noValidate {...reveal(1)}>
        <TextField
          label="Your name"
          placeholder="What should we call you?"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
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
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <p className={`${s.hint} ${longEnough ? s.hintOk : ''}`}>
          {longEnough ? <CheckIcon size={14} /> : null}
          At least {PASSWORD_MIN} characters
        </p>
        <Controller
          control={control}
          name="acceptTerms"
          render={({ field }) => (
            <div>
              <Checkbox
                checked={field.value}
                onChange={field.onChange}
                invalid={!!errors.acceptTerms}
                label="I agree to the Terms and Privacy Policy"
              >
                I agree to the <strong className={s.strongRose}>Terms</strong> and{' '}
                <strong className={s.strongRose}>Privacy Policy</strong>.
              </Checkbox>
              <div className={s.indented}>
                <LegalLinks lead="Read the" />
                {errors.acceptTerms ? (
                  <p role="alert" className={s.error}>
                    {errors.acceptTerms.message}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        />
        {problem ? <FormAlert message={problem} /> : null}
        <Button type="submit" loading={isSubmitting}>
          Create account
        </Button>
      </motion.form>
      <div className={s.spacer} />
      <motion.p className={s.footer} {...reveal(2)}>
        Already have an account?{' '}
        <Link to="/sign-in" replace className={s.link}>
          Sign in
        </Link>
      </motion.p>
    </AuthScreen>
  );
}
