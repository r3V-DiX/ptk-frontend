/**
 * src/lib/razorpay.ts
 *
 * Dynamic Razorpay Checkout SDK loader and modal launcher for PenToolkit.
 */

import { ptkClient } from '@/lib/api/client';
import { logger } from '@/lib/utils/logger';

export interface RazorpayOptions {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  image?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => Promise<void> | void;
  modal?: {
    ondismiss?: () => void;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
      on: (event: string, handler: (response: any) => void) => void;
    };
  }
}

/**
 * Loads the Razorpay Checkout v1 script dynamically if not already loaded.
 */
export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }

    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Initiates Razorpay Checkout flow for a given plan, selected currency, and optional organization ID.
 */
export async function initiateRazorpayCheckout({
  planId,
  planName,
  organizationId,
  currency = 'INR',
  annualBilling = false,
  onSuccess,
  onError,
  onDismiss,
}: {
  planId: string;
  planName: string;
  organizationId?: string;
  currency?: string;
  annualBilling?: boolean;
  onSuccess: (result: any) => void;
  onError: (errorMsg: string) => void;
  onDismiss?: () => void;
}) {
  try {
    const isLoaded = await loadRazorpayScript();
    if (!isLoaded || !window.Razorpay) {
      onError('Unable to load payment gateway SDK. Please check your internet connection.');
      return;
    }

    // 1. Create Checkout Order in target currency
    const rawRes = await ptkClient.post('/api/v2/billing/create-checkout', {
      plan_id: planId,
      organization_id: organizationId,
      currency: currency || 'INR',
      annual_billing: Boolean(annualBilling),
    });

    const body = rawRes?.data ?? rawRes;
    const checkoutData = (body?.data ?? body) as any;

    if (!checkoutData || (!checkoutData.order_id && !checkoutData.free_activated)) {
      throw new Error(body?.detail || body?.message || 'Invalid checkout order response from server.');
    }

    // Free tier immediate activation
    if (checkoutData?.free_activated) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ptk:quota-updated', { detail: checkoutData }));
      }
      onSuccess(checkoutData);
      return;
    }

    const keyId = (
      checkoutData.key_id ||
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
      ''
    ).trim();

    if (!keyId) {
      throw new Error('Payment gateway is not properly configured (missing Key ID). Please contact support.');
    }

    const orderCurrency = checkoutData.currency || currency || 'INR';

    const options: RazorpayOptions = {
      key: keyId,
      order_id: checkoutData.order_id,
      amount: checkoutData.amount,
      currency: orderCurrency,
      name: 'PenToolkit Security Platform',
      description: `${planName} · Enterprise Activation`,
      image: typeof window !== 'undefined' ? `${window.location.origin}/icon.svg` : '/icon.svg',
      prefill: checkoutData.prefill || {},
      notes: checkoutData.notes || {},
      theme: {
        color: '#7c3aed',
      },
      handler: async (response) => {
        try {
          // 2. Verify Payment on Backend with currency metadata
          const verifyResp = await ptkClient.post('/api/v2/billing/verify-payment', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            plan_id: planId,
            organization_id: organizationId,
            currency: orderCurrency,
            amount: checkoutData.amount,
          });

          const vBody = verifyResp?.data ?? verifyResp;
          const verifyData = vBody?.data ?? vBody;
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('ptk:quota-updated', { detail: verifyData }));
            window.dispatchEvent(new CustomEvent('ptk:quota_updated', { detail: verifyData }));
          }
          if (onSuccess) {
            await onSuccess(verifyData);
          }
        } catch (err: any) {
          logger.error('[Razorpay Verify Error]', { err });
          const msg =
            err?.response?.data?.detail ||
            err?.response?.data?.message ||
            err?.response?.data?.error?.message ||
            err?.response?.data?.error?.detail ||
            err?.error?.detail ||
            err?.message ||
            'Payment verification failed. Please contact support.';
          if (onError) {
            onError(msg);
          }
        }
      },
      modal: {
        ondismiss: () => {
          if (onDismiss) onDismiss();
        },
      },

    };


    const rzp = new window.Razorpay(options);
    rzp.open();
  } catch (err: any) {
    logger.error('[Razorpay Checkout Launcher Error]', { err });
    const msg =
      err?.response?.data?.detail ||
      err?.response?.data?.error?.message ||
      err?.message ||
      'Failed to initialize checkout order.';
    onError(msg);
  }
}

