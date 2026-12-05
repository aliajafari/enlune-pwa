import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Endpoints, Subscription, SubscriptionPlan } from '@enlune/core';
import { useSubscription } from './account';
import { meContextKey, useMeContext } from './queries';
import { useSession } from './session';
import { subscriptionKey } from './tracking';

export const TRIAL_DAYS = 3;

/** Formatted prices per plan, such as "$4.99"; empty without a checkout. */
export type PlanPrices = Partial<Record<SubscriptionPlan, string>>;

/** The person closed the checkout without paying. Not an error to show. */
export class BillingCancelledError extends Error {
  constructor() {
    super('Purchase cancelled');
  }
}

/**
 * Where Enlune Plus is bought on the web. `web` is RevenueCat Web Billing (the backend hands out
 * its public key); `simulated` is the backend's development purchase (staging); `none` means the
 * web app cannot sell yet and points to the mobile app.
 */
export type Billing = {
  kind: 'web' | 'simulated' | 'none';
  prices: (accountId: string) => Promise<PlanPrices>;
  /** `trial` starts the one free trial where the plan offers it. */
  purchase: (input: {
    plan: SubscriptionPlan;
    trial: boolean;
    accountId: string;
    email?: string | null;
  }) => Promise<Subscription>;
  /** Where a web plan is changed or cancelled; null when there is none. */
  managementUrl: (accountId: string) => Promise<string | null>;
};

const loadRevenueCat = () => import('./revenueCatWeb');

export function billingFor(api: Endpoints, subscription: Subscription | undefined): Billing {
  const key = subscription?.webBillingApiKey;
  if (key) {
    return {
      kind: 'web',
      prices: async (accountId) => (await loadRevenueCat()).webPrices(key, accountId),
      purchase: async ({ plan, accountId, email }) => {
        await (await loadRevenueCat()).webPurchase(key, accountId, plan, email);
        // Open access now instead of waiting for RevenueCat's webhook.
        return api.subscription.sync();
      },
      managementUrl: async (accountId) => (await loadRevenueCat()).webManagementUrl(key, accountId),
    };
  }
  if (subscription?.simulationAvailable) {
    return {
      kind: 'simulated',
      prices: () => Promise.resolve({}),
      purchase: ({ plan, trial }) =>
        trial ? api.subscription.startTrial(plan) : api.subscription.simulatePurchase(plan),
      managementUrl: () => Promise.resolve(null),
    };
  }
  return {
    kind: 'none',
    prices: () => Promise.resolve({}),
    purchase: () => Promise.reject(new Error('Enlune Plus is not on sale on the web yet.')),
    managementUrl: () => Promise.resolve(null),
  };
}

/** The trial can be offered: the server says eligible and nothing is active. */
export function canStartTrial(subscription: Subscription | undefined): boolean {
  return !!subscription && !subscription.active && subscription.trialEligible === true;
}

/** The billing for this account plus its account id and email (the checkout customer). */
export function useBilling() {
  const { api } = useSession();
  const subscription = useSubscription();
  const context = useMeContext();
  const billing = useMemo(() => billingFor(api, subscription.data), [api, subscription.data]);
  const account = context.data?.account;
  return {
    billing,
    subscription: subscription.data,
    accountId: account?.id ?? null,
    email: account?.email ?? null,
  };
}

/** Checkout prices, loaded when the Plus sheet opens. */
export function usePlanPrices(enabled: boolean) {
  const { billing, accountId } = useBilling();
  return useQuery({
    queryKey: ['billing', 'prices', billing.kind, accountId],
    queryFn: () => billing.prices(accountId!),
    enabled: enabled && billing.kind === 'web' && !!accountId,
    staleTime: 10 * 60_000,
  });
}

export function usePurchase() {
  const client = useQueryClient();
  const { billing, accountId, email, subscription } = useBilling();
  return useMutation({
    mutationFn: (plan: SubscriptionPlan) => {
      if (!accountId) throw new Error('Please try again in a moment.');
      return billing.purchase({ plan, trial: canStartTrial(subscription), accountId, email });
    },
    onSuccess: (data) => {
      client.setQueryData(subscriptionKey, data);
      return client.invalidateQueries({ queryKey: meContextKey });
    },
  });
}
