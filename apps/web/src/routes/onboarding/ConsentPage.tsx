import { useState } from 'react';
import { motion } from 'motion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@enlune/core';
import { AuthScreen, useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { FormAlert } from '@/components/FormAlert';
import { LegalLinks } from '@/components/LegalLinks';
import { LogoMark } from '@/components/LogoMark';
import { healthDataConsentKey, useHealthDataConsent } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { BackToWorkspace } from '@/routes/workspace/ModeSwitchCard';
import s from '@/components/AuthScreen.module.css';
import c from './onboarding.module.css';

const POINTS = [
  'Your periods, symptoms, mood and notes are health data.',
  'Enlune uses them only to run the app for you: predictions, reminders, and what you choose to share with a partner or doctor.',
  'We never sell them or use them for ads.',
  'You can download your data or delete your account at any time in Me.',
] as const;

/**
 * Explicit consent to processing health data (GDPR Art. 9), shown after every sign-in until the
 * current version is recorded on the server.
 */
export function ConsentPage() {
  const { api, signOut } = useSession();
  const queryClient = useQueryClient();
  const consent = useHealthDataConsent();
  const reveal = useReveal();
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const give = useMutation({
    mutationFn: (version: string) => api.me.giveHealthDataConsent(version),
    onSuccess: (data) => queryClient.setQueryData(healthDataConsentKey, data),
    onError: (error) => {
      if (isApiError(error) && error.status === 409) {
        setAgreed(false);
        setProblem('This text was just updated. Please read it again.');
        void consent.refetch();
        return;
      }
      setProblem("Couldn't save your choice. Check your connection and try again.");
    },
  });
  const version = consent.data?.currentVersion;

  return (
    <AuthScreen blobs="welcome" testId="consent">
      <motion.header className={c.consentHeader} {...reveal(0)}>
        <LogoMark size={56} />
        <h1 className={s.title}>Your health data</h1>
      </motion.header>
      <motion.ul className={c.points} {...reveal(1)}>
        {POINTS.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </motion.ul>
      <motion.div {...reveal(2)}>
        <Checkbox
          checked={agreed}
          onChange={(value) => {
            setAgreed(value);
            setProblem(null);
          }}
          label="I agree that Enlune processes my health data as described in the Privacy Policy"
        >
          I agree that Enlune processes my health data as described in the{' '}
          <strong className={s.strongRose}>Privacy Policy</strong>.
        </Checkbox>
        <div className={s.indented}>
          <LegalLinks lead="Read the" pages={['privacy', 'consumer-health-data']} />
        </div>
      </motion.div>
      {problem ? <FormAlert message={problem} /> : null}
      <motion.div className={c.actions} {...reveal(3)}>
        <Button
          disabled={!agreed || !version}
          loading={give.isPending}
          onClick={() => {
            if (version) give.mutate(version);
          }}
        >
          Continue
        </Button>
        <button type="button" className={s.textButton} onClick={() => void signOut()}>
          Sign out
        </button>
        <BackToWorkspace />
      </motion.div>
    </AuthScreen>
  );
}
