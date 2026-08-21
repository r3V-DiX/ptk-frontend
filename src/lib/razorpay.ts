/**
 * src/lib/razorpay.ts
 *
 * Dynamic Razorpay Checkout SDK loader and modal launcher for PenToolkit.
 */

import { ptkClient } from '@/lib/api/client';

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
 * Initiates Razorpay Checkout flow for a given plan and optional organization ID.
 */
export async function initiateRazorpayCheckout({
  planId,
  planName,
  organizationId,
  onSuccess,
  onError,
  onDismiss,
}: {
  planId: string;
  planName: string;
  organizationId?: string;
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

    // 1. Create Checkout Order
    const { data: resp } = await ptkClient.post('/api/v2/billing/create-checkout', {
      plan_id: planId,
      organization_id: organizationId,
    });

    const checkoutData = resp.data;

    // Free tier immediate activation
    if (checkoutData?.free_activated) {
      onSuccess(checkoutData);
      return;
    }

    const options: RazorpayOptions = {
      key: checkoutData.key_id,
      order_id: checkoutData.order_id,
      amount: checkoutData.amount,
      currency: checkoutData.currency || 'INR',
      name: 'PenToolkit',
      description: `Subscription Upgrade: ${planName}`,
      image: '/icon.svg',
      prefill: checkoutData.prefill || {},
      notes: checkoutData.notes || {},
      theme: {
        color: '#4f46e5',
      },
      handler: async (response) => {
        try {
          // 2. Verify Payment on Backend
          const verifyResp = await ptkClient.post('/api/v2/billing/verify-payment', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            plan_id: planId,
            organization_id: organizationId,
          });

          const verifyData = verifyResp.data?.data || verifyResp.data;
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('ptk:quota-updated', { detail: verifyData }));
          }
          onSuccess(verifyData);
        } catch (err: any) {

          const msg =
            err?.response?.data?.detail ||
            err?.response?.data?.error?.message ||
            'Payment verification failed. Please contact support.';
          onError(msg);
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
    const msg =
      err?.response?.data?.detail ||
      err?.response?.data?.error?.message ||
      'Failed to initialize checkout order.';
    onError(msg);
  }
}
