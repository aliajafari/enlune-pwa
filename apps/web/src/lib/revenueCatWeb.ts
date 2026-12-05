import type { SubscriptionPlan } from '@enlune/core';
import { BillingCancelledError, type PlanPrices } from './billing';

/**
 * RevenueCat Web Billing (its own Stripe checkout). The SDK is large, so it loads only when the
 * person opens Enlune Plus. The RevenueCat customer is the backend account id, like the mobile
 * app, so a plan bought here also unlocks the phone app.
 */
async function instance(apiKey: string, accountId: string) {
  const { Purchases } = await import('@revenuecat/purchases-js');
  if (Purchases.isConfigured()) {
    const purchases = Purchases.getSharedInstance();
    if (purchases.getAppUserId() !== accountId) await purchases.changeUser(accountId);
    return purchases;
  }
  return Purchases.configure({ apiKey, appUserId: accountId });
}

async function packages(apiKey: string, accountId: string) {
  const purchases = await instance(apiKey, accountId);
  const current = (await purchases.getOfferings()).current;
  return { purchases, monthly: current?.monthly ?? null, yearly: current?.annual ?? null };
}

export async function webPrices(apiKey: string, accountId: string): Promise<PlanPrices> {
  const { monthly, yearly } = await packages(apiKey, accountId);
  const prices: PlanPrices = {};
  if (monthly) prices.monthly = monthly.webBillingProduct.currentPrice.formattedPrice;
  if (yearly) prices.yearly = yearly.webBillingProduct.currentPrice.formattedPrice;
  return prices;
}

/** Opens RevenueCat's checkout over the page; resolves once paid. */
export async function webPurchase(
  apiKey: string,
  accountId: string,
  plan: SubscriptionPlan,
  email?: string | null,
): Promise<void> {
  const { ErrorCode, PurchasesError } = await import('@revenuecat/purchases-js');
  const found = await packages(apiKey, accountId);
  const rcPackage = plan === 'yearly' ? found.yearly : found.monthly;
  if (!rcPackage) throw new Error('This plan is not available right now.');
  try {
    await found.purchases.purchase({
      rcPackage,
      customerEmail: email ?? undefined,
      skipSuccessPage: true,
    });
  } catch (error) {
    if (error instanceof PurchasesError && error.errorCode === ErrorCode.UserCancelledError) {
      throw new BillingCancelledError();
    }
    throw error;
  }
}

/** RevenueCat's customer portal, where a web plan is changed or cancelled. */
export async function webManagementUrl(apiKey: string, accountId: string): Promise<string | null> {
  const purchases = await instance(apiKey, accountId);
  return (await purchases.getCustomerInfo()).managementURL;
}
