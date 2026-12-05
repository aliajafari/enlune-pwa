import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { commonErrorMessage, formatLongDate, toLocalDate } from '@enlune/core';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { PlusSheet } from '@/components/logging/PlusSheet';
import { useSubscription } from '@/lib/account';
import { useSession } from '@/lib/session';
import { subscriptionKey } from '@/lib/tracking';
import styles from './me.module.css';

const PLUS_TEXT =
  'Enlune Plus adds every symptom, pain, energy and notes, your full cycle history with averages, partner sharing and doctor discounts. Start it in the Enlune app and it works here too, on the same account.';

/** Current plan and when it ends. Buying and store plans are handled in the mobile app for now. */
export function SubscriptionCard() {
  const { api } = useSession();
  const client = useQueryClient();
  const subscription = useSubscription();
  const [open, setOpen] = useState(false);
  const cancel = useMutation({
    mutationFn: () => api.subscription.cancel(),
    onSuccess: (data) => client.setQueryData(subscriptionKey, data),
  });
  const data = subscription.data;
  if (!data) return null;
  const day = (iso: string | null | undefined) =>
    iso ? formatLongDate(toLocalDate(new Date(iso))) : null;
  const until = day(data.expiresAt);
  const trialEnd = data.trialing ? day(data.trialEndsAt) : null;
  const renews = data.plan === 'yearly' ? 'yearly' : 'monthly';
  return (
    <section
      className={`${styles.card} ${data.active ? styles.plusCard : ''}`}
      aria-label="Subscription"
    >
      <p className={styles.planTitle}>
        {data.active ? (data.trialing ? 'Enlune Plus · Free trial' : 'Enlune Plus') : 'Free plan'}
      </p>
      <p className={styles.planDetail}>
        {trialEnd
          ? data.autoRenew
            ? `Free until ${trialEnd}, then renews ${renews}.`
            : `Your trial ends on ${trialEnd}. Nothing will be charged.`
          : data.active && until
            ? data.autoRenew
              ? `Renews on ${until}`
              : `Ends on ${until}`
            : 'Tracking and doctor chat are free. Enlune Plus adds the rest.'}
      </p>
      {cancel.isError ? <FormAlert message={commonErrorMessage(cancel.error)} /> : null}
      {data.active ? (
        data.storeManaged ? (
          <p className={styles.planNote}>
            Change or cancel it in the App Store or Google Play, where you started it.
          </p>
        ) : data.autoRenew ? (
          <Button variant="outline" loading={cancel.isPending} onClick={() => cancel.mutate()}>
            {trialEnd ? 'Cancel trial' : 'Stop renewal'}
          </Button>
        ) : null
      ) : (
        <Button onClick={() => setOpen(true)}>Get Enlune Plus</Button>
      )}
      <PlusSheet open={open} onClose={() => setOpen(false)} text={PLUS_TEXT} />
    </section>
  );
}
