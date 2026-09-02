'use client';
// src/contexts/currency-context.tsx
// Authoritative Pentoolkit V2 Global Currency Context (INR Base, Multi-Currency Suite)

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'CAD' | 'AUD' | 'SGD';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  name: string;
  flag: string;
  rateToInr: number; // Baseline: 1 TargetCurrency = X INR
  locale: string;
}

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    flag: '🇮🇳',
    rateToInr: 1.0,
    locale: 'en-IN',
  },
  {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    flag: '🇺🇸',
    rateToInr: 95.0, // 1000 INR = $10.53 USD
    locale: 'en-US',
  },
  {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    flag: '🇪🇺',
    rateToInr: 110.0, // 1000 INR = €9.09 EUR
    locale: 'de-DE',
  },
  {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    flag: '🇬🇧',
    rateToInr: 125.0, // 1000 INR = £8.00 GBP
    locale: 'en-GB',
  },
  {
    code: 'AED',
    symbol: 'AED ',
    name: 'UAE Dirham',
    flag: '🇦🇪',
    rateToInr: 25.87, // 1000 INR = AED 38.65
    locale: 'ar-AE',
  },
  {
    code: 'CAD',
    symbol: 'C$',
    name: 'Canadian Dollar',
    flag: '🇨🇦',
    rateToInr: 67.50, // 1000 INR = C$14.81
    locale: 'en-CA',
  },
  {
    code: 'AUD',
    symbol: 'A$',
    name: 'Australian Dollar',
    flag: '🇦🇺',
    rateToInr: 61.20, // 1000 INR = A$16.34
    locale: 'en-AU',
  },
  {
    code: 'SGD',
    symbol: 'S$',
    name: 'Singapore Dollar',
    flag: '🇸🇬',
    rateToInr: 71.40, // 1000 INR = S$14.00
    locale: 'en-SG',
  },
];

const CURRENCY_STORAGE_KEY = 'ptk_selected_currency';
const LIVE_FX_STORAGE_KEY = 'ptk_live_fx_rates';

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  currencies: CurrencyMeta[];
  currentCurrency: CurrencyMeta;
  convertInr: (amountInr: number, targetCurrency?: CurrencyCode) => number;
  formatAmount: (amountInr: number, targetCurrency?: CurrencyCode) => string;
  formatPrice: (
    amountInr: number,
    options?: {
      currency?: CurrencyCode;
      isAnnual?: boolean;
      discountFactor?: number;
    }
  ) => string;
}

const CurrencyContext = createContext<CurrencyContextType | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>('INR');
  const [liveRates, setLiveRates] = useState<Partial<Record<CurrencyCode, number>>>({});

  // Restore saved currency choice
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null;
      if (saved && SUPPORTED_CURRENCIES.some((c) => c.code === saved)) {
        setCurrencyState(saved);
      }
    } catch {
      // Storage unavailable or disabled
    }
  }, []);

  // Fetch or restore live real-time FX exchange rates
  useEffect(() => {
    try {
      const cached = localStorage.getItem(LIVE_FX_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.rates && Date.now() - (parsed.timestamp || 0) < 6 * 3600 * 1000) {
          setLiveRates(parsed.rates);
          return;
        }
      }
    } catch {}

    if (typeof window !== 'undefined') {
      fetch('https://open.er-api.com/v6/latest/INR')
        .then((res) => res.json())
        .then((data) => {
          if (data && data.result === 'success' && data.rates) {
            const computedRates: Partial<Record<CurrencyCode, number>> = {};
            SUPPORTED_CURRENCIES.forEach((c) => {
              if (c.code === 'INR') {
                computedRates[c.code] = 1.0;
              } else if (data.rates[c.code] && data.rates[c.code] > 0) {
                computedRates[c.code] = 1.0 / data.rates[c.code];
              }
            });
            setLiveRates(computedRates);
            try {
              localStorage.setItem(
                LIVE_FX_STORAGE_KEY,
                JSON.stringify({ rates: computedRates, timestamp: Date.now() })
              );
            } catch {}
          }
        })
        .catch(() => {
          // Gracefully fallback to baseline rates
        });
    }
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    } catch {
      // Storage unavailable
    }
  }, []);

  const currentCurrency = useMemo(() => {
    const meta = SUPPORTED_CURRENCIES.find((c) => c.code === currency) || SUPPORTED_CURRENCIES[0];
    const activeRate = liveRates[currency] || meta.rateToInr;
    return { ...meta, rateToInr: activeRate };
  }, [currency, liveRates]);

  const convertInr = useCallback(
    (amountInr: number, targetCurrency?: CurrencyCode): number => {
      if (!amountInr || amountInr === 0) return 0;
      const targetCode = targetCurrency || currency;
      if (targetCode === 'INR') return amountInr;

      const meta = SUPPORTED_CURRENCIES.find((c) => c.code === targetCode) || SUPPORTED_CURRENCIES[0];
      const rate = liveRates[targetCode] || meta.rateToInr;
      return amountInr / rate;
    },
    [currency, liveRates]
  );

  const formatAmount = useCallback(
    (amountInr: number, targetCurrency?: CurrencyCode): string => {
      const targetCode = targetCurrency || currency;
      const meta = SUPPORTED_CURRENCIES.find((c) => c.code === targetCode) || SUPPORTED_CURRENCIES[0];
      if (amountInr === 0) {
        return `${meta.symbol}0`;
      }
      if (targetCode === 'INR') {
        return `${meta.symbol}${Math.round(amountInr).toLocaleString('en-IN')}`;
      }

      const converted = convertInr(amountInr, targetCode);
      // Format foreign currencies with 2 decimal places for accurate pricing
      const formattedNum = converted.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return `${meta.symbol}${formattedNum}`;
    },
    [currency, convertInr]
  );

  const formatPrice = useCallback(
    (
      amountInr: number,
      options?: {
        currency?: CurrencyCode;
        isAnnual?: boolean;
        discountFactor?: number;
      }
    ): string => {
      const targetCode = options?.currency || currency;
      let base = amountInr;
      if (options?.isAnnual) {
        const factor = options.discountFactor ?? 0.8;
        base = Math.round(base * factor);
      }
      return formatAmount(base, targetCode);
    },
    [currency, formatAmount]
  );

  const value = useMemo<CurrencyContextType>(() => ({
    currency,
    setCurrency,
    currencies: SUPPORTED_CURRENCIES,
    currentCurrency,
    convertInr,
    formatAmount,
    formatPrice,
  }), [currency, setCurrency, currentCurrency, convertInr, formatAmount, formatPrice]);

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextType {
  const context = useContext(CurrencyContext);
  if (!context) {
    const defaultMeta = SUPPORTED_CURRENCIES[0];
    return {
      currency: 'INR',
      setCurrency: () => {},
      currencies: SUPPORTED_CURRENCIES,
      currentCurrency: defaultMeta,
      convertInr: (amount) => amount,
      formatAmount: (amount) => `₹${amount.toLocaleString('en-IN')}`,
      formatPrice: (amount) => `₹${amount.toLocaleString('en-IN')}`,
    };
  }
  return context;
}
