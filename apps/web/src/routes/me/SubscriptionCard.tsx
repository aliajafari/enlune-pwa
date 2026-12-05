import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { commonErrorMessage, formatLongDate, toLocalDate, type Subscription } from '@enlune/core';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { PlusSheet } from '@/components/plus/PlusSheet';
import { useSubscription } from '@/lib/account';
import { useBilling } from '@/lib/billing';
import { openInNewTab } from '@/lib/chatFiles';
import { useSession } from '@/lib/session';
import { subscriptionKey } from '@/lib/tracking';
import styles from './me.module.css';

/** Where a store plan is changed; web plans open RevenueCat's customer portal instead. */
const STORE_NOTE: Partial<Record<NonNullable<Subscription['source']>, string>> = {
  app_store: 'Change or cancel it in the App Store, where you started it.',
  play_store: 'Change or cancel it in Google Play, where you started it.',
};

/** Current plan, when it ends, and where to buy, cancel or manage it. */
export function SubscriptionCard() {
  const { api } = useSession();
  const client = useQueryClient();
  const subscription = useSubscription();
  const { billing, accountId } = useBilling();
  const [open, setOpen] = useState(false);
  const cancel = useMutation({
    mutationFn: () => api.subscription.cancel(),
    onSuccess: (data) => client.setQueryData(subscriptionKey, data),
  });
  const manage = useMutation({
    mutationFn: () =>
      openInNewTab(async () => {
        const url = accountId ? await billing.managementUrl(accountId) : null;
        if (!url) throw new Error('No management page');
        return url;
      }),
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
      {manage.isError ? (
        <FormAlert message="The subscription page could not be opened. Please try again." />
      ) : null}
      {data.active ? (
        data.source === 'web' && billing.kind === 'web' ? (
          <Button variant="outline" loading={manage.isPending} onClick={() => manage.mutate()}>
            Manage subscription
          </Button>
        ) : data.storeManaged ? (
          <p className={styles.planNote}>
            {(data.source && STORE_NOTE[data.source]) ??
              'Change or cancel it where you started it.'}
          </p>
        ) : data.autoRenew ? (
          <Button variant="outline" loading={cancel.isPending} onClick={() => cancel.mutate()}>
            {trialEnd ? 'Cancel trial' : 'Stop renewal'}
          </Button>
        ) : null
      ) : (
        <Button onClick={() => setOpen(true)}>Get Enlune Plus</Button>
      )}
      <PlusSheet open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
