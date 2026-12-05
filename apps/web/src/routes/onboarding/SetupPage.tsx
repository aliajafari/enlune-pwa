import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import {
  addDays,
  commonErrorMessage,
  createSetupSchema,
  CYCLE,
  defaultBirthDate,
  deviceTimeZone,
  LAST_PERIOD_MAX_DAYS_AGO,
  PERIOD,
  toLocalDate,
  type SetupValues,
} from '@enlune/core';
import { AuthScreen, useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { Stepper } from '@/components/pickers/Stepper';
import { meContextKey } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { BackToWorkspace } from '@/routes/workspace/ModeSwitchCard';
import { BirthDatePicker } from './BirthDatePicker';
import { LastPeriodField } from './LastPeriodField';
import s from '@/components/AuthScreen.module.css';
import c from './onboarding.module.css';

/** Level recorded for the first day of the last period. It can be edited later. */
export const FIRST_DAY_LEVEL = 'medium' as const;

/** "About you": birth date, last period start, usual cycle and period length. */
export function SetupPage() {
  const { api } = useSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const reveal = useReveal();
  const [problem, setProblem] = useState<string | null>(null);
  const today = useMemo(() => toLocalDate(new Date()), []);
  const schema = useMemo(() => createSetupSchema(today), [today]);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SetupValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      birthDate: defaultBirthDate(today),
      lastPeriodStart: null,
      dontRemember: false,
      cycleLength: CYCLE.default,
      periodLength: PERIOD.default,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setProblem(null);
    try {
      await api.me.updateProfile({
        birthDate: values.birthDate,
        usualCycleLengthDays: values.cycleLength,
        usualPeriodLengthDays: values.periodLength,
        locale: 'en',
        timezone: deviceTimeZone(),
      });
      if (!values.dontRemember && values.lastPeriodStart) {
        await api.cycle.upsertBleedingDay(values.lastPeriodStart, { level: FIRST_DAY_LEVEL });
      }
      // Refetch the context so the gate sees onboarding as complete before leaving Setup.
      await queryClient.invalidateQueries({ queryKey: meContextKey });
      await navigate('/', { replace: true });
    } catch (error) {
      setProblem(commonErrorMessage(error));
    }
  });

  return (
    <AuthScreen testId="setup">
      <div
        className={c.progress}
        role="progressbar"
        aria-label="Setup progress"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={2}
        aria-valuetext="Step 2 of 3"
      >
        <span className={c.barOn} />
        <span className={c.barOn} />
        <span />
      </div>
      <motion.header {...reveal(0)}>
        <h1 className={s.title}>About you</h1>
        <p className={s.subtitle}>
          This helps Enlune predict your phases from day one. You can change it anytime in Me.
        </p>
      </motion.header>
      <form className={c.setupForm} onSubmit={onSubmit} noValidate>
        <motion.section className={c.card} {...reveal(1)}>
          <div className={c.cardHeader}>
            <h2 className={c.cardTitle}>Your birth date</h2>
            <span className={c.required}>Required</span>
          </div>
          <Controller
            control={control}
            name="birthDate"
            render={({ field }) => (
              <BirthDatePicker value={field.value} onChange={field.onChange} today={today} />
            )}
          />
          {errors.birthDate ? (
            <p role="alert" className={s.error}>
              {errors.birthDate.message}
            </p>
          ) : null}
        </motion.section>
        <motion.div {...reveal(2)}>
          <Controller
            control={control}
            name="dontRemember"
            render={({ field: dontRemember }) => (
              <Controller
                control={control}
                name="lastPeriodStart"
                render={({ field: date }) => (
                  <LastPeriodField
                    value={date.value}
                    dontRemember={dontRemember.value}
                    onChange={date.onChange}
                    onDontRemember={dontRemember.onChange}
                    minDate={addDays(today, -LAST_PERIOD_MAX_DAYS_AGO)}
                    maxDate={today}
                    error={errors.lastPeriodStart?.message}
                  />
                )}
              />
            )}
          />
        </motion.div>
        <motion.div {...reveal(3)}>
          <Controller
            control={control}
            name="cycleLength"
            render={({ field }) => (
              <Stepper
                title="Cycle length"
                description="Day 1 of one period to day 1 of the next"
                value={field.value}
                min={CYCLE.min}
                max={CYCLE.max}
                unit="days"
                onChange={field.onChange}
              />
            )}
          />
        </motion.div>
        <motion.div {...reveal(4)}>
          <Controller
            control={control}
            name="periodLength"
            render={({ field }) => (
              <Stepper
                title="Period length"
                description="How many days you usually bleed"
                value={field.value}
                min={PERIOD.min}
                max={PERIOD.max}
                unit="days"
                onChange={field.onChange}
              />
            )}
          />
        </motion.div>
        <p className={c.note}>
          Not sure? Keep {CYCLE.default} and {PERIOD.default}. Enlune learns your real numbers from
          what you log.
        </p>
        <div className={c.footer}>
          {problem ? <FormAlert message={problem} /> : null}
          <Button type="submit" loading={isSubmitting}>
            Continue
          </Button>
          <BackToWorkspace />
        </div>
      </form>
    </AuthScreen>
  );
}
