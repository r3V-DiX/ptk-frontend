'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ptkClient, CONSENT_REQUIRED_EVENT } from '@/lib/api/client';

export interface ConsentStatus {
  has_consent:        boolean;
  consent_version:    string | null;
  last_updated:       string | null;
  current_version:    string;
  needs_update:       boolean;
  grace_period_until: string | null;
}

interface ConsentContextValue {
  consentRequired:   boolean;
  needsUpdate:       boolean;
  gracePeriodUntil:  string | null;
  consentVersion:    string | null;
  currentVersion:    string;
  checking:          boolean;
  onConsentAccepted: () => void;
}

const ConsentContext = createContext<ConsentContextValue>({
  consentRequired:   false,
  needsUpdate:       false,
  gracePeriodUntil:  null,
  consentVersion:    null,
  currentVersion:    '1.0',
  checking:          true,
  onConsentAccepted: () => {},
});

export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const [consentRequired,  setConsentRequired]  = useState(false);
  const [needsUpdate,      setNeedsUpdate]      = useState(false);
  const [gracePeriodUntil, setGracePeriodUntil] = useState<string | null>(null);
  const [consentVersion,   setConsentVersion]   = useState<string | null>(null);
  const [currentVersion,   setCurrentVersion]   = useState('1.0');
  const [checking,         setChecking]         = useState(true);
  const checkedRef = useRef(false);

  const applyStatus = useCallback((status: ConsentStatus) => {
    setConsentVersion(status.consent_version);
    setCurrentVersion(status.current_version);
    setNeedsUpdate(status.needs_update);
    setGracePeriodUntil(status.grace_period_until ?? null);

    const graceExpired =
      status.needs_update &&
      status.grace_period_until !== null &&
      new Date() > new Date(status.grace_period_until);

    setConsentRequired(!status.has_consent || graceExpired);
  }, []);

  const checkConsent = useCallback(async () => {
    if (checkedRef.current) return;
    checkedRef.current = true;
    try {
      const res = await ptkClient.get<ConsentStatus>('/api/v1/privacy/consent/status');
      applyStatus(res.data);
    } catch {
      // Network failure — don't block. Real consent errors arrive via the event.
    } finally {
      setChecking(false);
    }
  }, [applyStatus]);

  useEffect(() => {
    checkConsent();
  }, [checkConsent]);

  // React to 403 CONSENT_REQUIRED events from ptkClient.
  // client.ts silences these once markConsentAccepted() is called, so this
  // handler only fires for legitimate "no consent" states, not stale requests.
  useEffect(() => {
    const handler = () => {
      setConsentRequired(true);
      setChecking(false);
    };
    window.addEventListener(CONSENT_REQUIRED_EVENT, handler);
    return () => window.removeEventListener(CONSENT_REQUIRED_EVENT, handler);
  }, []);

  const onConsentAccepted = useCallback(() => {
    setConsentRequired(false);
    setNeedsUpdate(false);
    setGracePeriodUntil(null);
    // ConsentWall calls window.location.reload() after this.
  }, []);

  // Block ALL children until the status check resolves so no API requests
  // fire before we know consent state.
  if (checking) {
    return (
      <ConsentContext.Provider value={{
        consentRequired, needsUpdate, gracePeriodUntil,
        consentVersion, currentVersion, checking,
        onConsentAccepted,
      }}>
        <div style={{
          minHeight:       '100vh',
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'center',
          backgroundColor: 'var(--bg-primary)',
        }}>
          <span style={{
            display:        'inline-block',
            width:          20,
            height:         20,
            border:         '2px solid var(--border-default)',
            borderTopColor: 'var(--accent-primary)',
            borderRadius:   '50%',
            animation:      'consent-spin 0.8s linear infinite',
          }} />
          <style>{`@keyframes consent-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </ConsentContext.Provider>
    );
  }

  return (
    <ConsentContext.Provider value={{
      consentRequired, needsUpdate, gracePeriodUntil,
      consentVersion, currentVersion, checking,
      onConsentAccepted,
    }}>
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  return useContext(ConsentContext);
}
