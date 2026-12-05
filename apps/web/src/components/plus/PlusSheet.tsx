import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { commonErrorMessage, type SubscriptionPlan } from '@enlune/core';
import { Button } from '../Button';
import { FormAlert } from '../FormAlert';
import { LegalLinks } from '../LegalLinks';
import { Sheet } from '../Sheet';
import { CheckIcon } from '../icons';
import {
  BillingCancelledError,
  canStartTrial,
  TRIAL_DAYS,
  useBilling,
  usePlanPrices,
  usePurchase,
} from '@/lib/billing';
import styles from './plus.module.css';

const BENEFITS = [
  'Every symptom, pain, energy and private notes',
  'Your full cycle history with averages',
  'Partner sharing and feelings',
  'A discount on doctor visits',
];

const PLAN_LABEL: Record<SubscriptionPlan, string> = { yearly: 'Yearly', monthly: 'Monthly' };

/**
 * Enlune Plus: what it adds, the two plans and the checkout. On the web the checkout is
 * RevenueCat Web Billing; staging uses the backend's test purchase. Without either, it says to
 * start Plus in the mobile app (the same account unlocks the web).
 */
export function PlusSheet({
  open,
  onClose,
  text,
}: {
  open: boolean;
  onClose: () => void;
  /** Why Plus is shown here, one sentence. */
  text?: string;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Enlune Plus">
      {open ? <PlusContent onClose={onClose} text={text} /> : null}
    </Sheet>
  );
}

function PlusContent({ onClose, text }: { onClose: () => void; text?: string }) {
  const reduce = useReducedMotion();
  const { billing, subscription } = useBilling();
  const prices = usePlanPrices(true);
  const purchase = usePurchase();
  const [plan, setPlan] = useState<SubscriptionPlan>('yearly');
  const trial = canStartTrial(subscription);

  if (subscription?.active) {
    return (
      <div className={styles.body}>
        <p className={styles.lead}>You have Enlune Plus. Everything is unlocked.</p>
        <Button onClick={onClose}>Done</Button>
      </div>
    );
  }

  if (billing.kind === 'none') {
    return (
      <div className={styles.body}>
        {text ? <p className={styles.lead}>{text}</p> : null}
        <Benefits />
        <p className={styles.note}>
          Start Enlune Plus in the Enlune app on your phone and it works here too, on the same
          account.
        </p>
        <Button variant="outline" onClick={onClose}>
          OK
        </Button>
      </div>
    );
  }

  const error =
    purchase.error && !(purchase.error instanceof BillingCancelledError)
      ? commonErrorMessage(purchase.error)
      : prices.isError
        ? 'Prices could not be loaded. Check your connection and try again.'
        : null;
  const priceOf = (p: SubscriptionPlan) => prices.data?.[p];
  const loadingPrices = billing.kind === 'web' && prices.isPending;

  return (
    <div className={styles.body}>
      {text ? <p className={styles.lead}>{text}</p> : null}
      <Benefits />
      <div className={styles.plans} role="radiogroup" aria-label="Plan">
        {(['yearly', 'monthly'] as const).map((p) => (
          <motion.button
            key={p}
            type="button"
            role="radio"
            aria-checked={plan === p}
            className={`${styles.plan} ${plan === p ? styles.planOn : ''}`}
            onClick={() => setPlan(p)}
            whileTap={reduce ? undefined : { scale: 0.98 }}
          >
            <span className={styles.radio} aria-hidden="true">
              {plan === p ? <CheckIcon size={14} /> : null}
            </span>
            <span className={styles.planText}>
              <span className={styles.planName}>
                {PLAN_LABEL[p]}
                {p === 'yearly' ? <span className={styles.badge}>Best value</span> : null}
              </span>
              <span className={styles.planPrice}>
                {loadingPrices
                  ? 'Loading price…'
                  : priceOf(p)
                    ? `${priceOf(p)} / ${p === 'yearly' ? 'year' : 'month'}`
                    : billing.kind === 'simulated'
                      ? 'Test purchase (staging)'
                      : 'Price shown at checkout'}
              </span>
            </span>
          </motion.button>
        ))}
      </div>
      {error ? <FormAlert message={error} /> : null}
      <Button
        loading={purchase.isPending}
        disabled={loadingPrices}
        onClick={() =>
          purchase.mutate(plan, {
            onSuccess: (data) => {
              if (data.active) onClose();
            },
          })
        }
      >
        {trial ? `Start ${TRIAL_DAYS}-day free trial` : 'Continue'}
      </Button>
      <p className={styles.note}>
        {trial
          ? `Free for ${TRIAL_DAYS} days, then renews ${plan}. Cancel before the trial ends and nothing is charged.`
          : `Renews ${plan} until you cancel. Manage it any time from Me.`}{' '}
        Works on the web and in the Enlune app.
      </p>
      <LegalLinks lead="By continuing you agree to the" />
    </div>
  );
}

function Benefits() {
  return (
    <ul className={styles.benefits}>
      {BENEFITS.map((b) => (
        <li key={b}>
          <span className={styles.tick} aria-hidden="true">
            <CheckIcon size={14} />
          </span>
          {b}
        </li>
      ))}
    </ul>
  );
}
