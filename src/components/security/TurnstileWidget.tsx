'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          action?: string;
          cData?: string;
          callback?: (token: string) => void;
          'error-callback'?: () => void;
          'expired-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'flexible' | 'compact';
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
      getResponse: (widgetId?: string) => string | undefined;
    };
  }
}

export type TurnstileAction = 'login' | 'register' | 'contact';

export interface TurnstileWidgetProps {
  action: TurnstileAction;
  onTokenChange: (token: string) => void;
  resetSignal?: number;
  theme?: 'auto' | 'light' | 'dark';
  size?: 'normal' | 'flexible' | 'compact';
  id?: string;
  className?: string;
}

const DEFAULT_TURNSTILE_SITE_KEY = '0x4AAAAAAFPOLA69R-ccC9fv';
const TURNSTILE_SCRIPT_ID = 'cloudflare-turnstile-script';
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/**
 * Reusable Cloudflare Turnstile (Managed Mode) widget.
 * Handles script injection, explicit rendering, token lifecycle callbacks,
 * script-load error recovery, and external reset via `resetSignal`.
 */
export function TurnstileWidget({
  action,
  onTokenChange,
  resetSignal = 0,
  theme = 'auto',
  size = 'flexible',
  id,
  className,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const [loadError, setLoadError] = useState(false);
  const [mountAttempt, setMountAttempt] = useState(0);

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  const handleRetry = useCallback(() => {
    setLoadError(false);
    onTokenChangeRef.current('');
    if (typeof document !== 'undefined') {
      const broken = document.getElementById(TURNSTILE_SCRIPT_ID);
      if (broken && broken.getAttribute('data-turnstile-error') === 'true') {
        broken.remove();
      }
    }
    setMountAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || DEFAULT_TURNSTILE_SITE_KEY;
    if (!siteKey || typeof window === 'undefined') return;

    const cleanupWidget = () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore cleanup errors on stale widget
        }
        widgetIdRef.current = null;
      }
    };

    const renderWidget = () => {
      if (!isMounted || !containerRef.current || !window.turnstile) return;
      setLoadError(false);
      cleanupWidget();
      containerRef.current.innerHTML = '';
      try {
        const widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          action,
          theme,
          size,
          callback: (token: string) => {
            if (isMounted) {
              setLoadError(false);
              onTokenChangeRef.current(token);
            }
          },
          'expired-callback': () => {
            if (isMounted) onTokenChangeRef.current('');
          },
          'error-callback': () => {
            if (isMounted) {
              onTokenChangeRef.current('');
              setLoadError(true);
            }
          },
        });
        widgetIdRef.current = widgetId;
      } catch (err) {
        console.warn('[Turnstile] Render failed:', err);
        if (isMounted) setLoadError(true);
      }
    };

    const handleScriptError = () => {
      const el = document.getElementById(TURNSTILE_SCRIPT_ID);
      if (el) el.setAttribute('data-turnstile-error', 'true');
      if (isMounted) {
        onTokenChangeRef.current('');
        setLoadError(true);
      }
    };

    if (window.turnstile) {
      renderWidget();
      return () => {
        isMounted = false;
        cleanupWidget();
      };
    }

    let script = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
    if (script && script.getAttribute('data-turnstile-error') === 'true') {
      script.remove();
      script = null;
    }

    if (!script) {
      script = document.createElement('script');
      script.id = TURNSTILE_SCRIPT_ID;
      script.src = TURNSTILE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.addEventListener('load', renderWidget);
      script.addEventListener('error', handleScriptError);
      document.head.appendChild(script);
    } else {
      script.addEventListener('load', renderWidget);
      script.addEventListener('error', handleScriptError);
    }

    return () => {
      isMounted = false;
      script?.removeEventListener('load', renderWidget);
      script?.removeEventListener('error', handleScriptError);
      cleanupWidget();
    };
  }, [action, theme, size, mountAttempt]);

  useEffect(() => {
    if (resetSignal <= 0) return;
    onTokenChangeRef.current('');
    if (widgetIdRef.current && typeof window !== 'undefined' && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch (err) {
        console.warn('[Turnstile] Reset failed:', err);
      }
    }
  }, [resetSignal]);

  return (
    <div className={className} style={{ minHeight: 64 }}>
      <div ref={containerRef} id={id} className="w-full" />
      {loadError ? (
        <div
          role="alert"
          className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
        >
          <span>Security verification could not load. Check your network or blocker and retry.</span>
          <button
            type="button"
            onClick={handleRetry}
            className="shrink-0 cursor-pointer font-semibold text-[var(--accent-primary-text)] underline transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default TurnstileWidget;
