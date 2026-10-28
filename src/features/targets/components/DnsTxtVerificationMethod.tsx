'use client';
// src/features/targets/components/DnsTxtVerificationMethod.tsx
// DNS TXT challenge detail view — numbered steps, record copy, verify action.

import React, { useState, useEffect } from 'react';
import { RefreshCw, Loader2, AlertCircle, CheckCircle, Copy } from 'lucide-react';
import type { OwnershipChallenge } from '../services/targets.service';

interface Props {
  challenge: OwnershipChallenge;
  onVerify: () => void;
  working: boolean;
  actionError: string | null;
  actionMessage: string | null;
  targetHost: string;
  lastChecked?: Date | null;
  onSwitchMethod?: () => void;
  onRegenerate?: () => void;
}

function escapeRegExp(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function CopyLine({ label, value, ariaLabel }: { label: string; value: string; ariaLabel: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => undefined);
  };
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '6px 10px' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, flex: 1, wordBreak: 'break-all', color: 'var(--text-primary)' }}>{value}</span>
        <button
          onClick={copy}
          aria-label={ariaLabel}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-elevated)]"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: copied ? 'var(--status-success)' : 'var(--text-muted)', padding: 2, display: 'flex', alignItems: 'center', flexShrink: 0 }}
        >
          {copied ? <CheckCircle aria-hidden="true" size={13} /> : <Copy aria-hidden="true" size={13} />}
        </button>
      </div>
    </div>
  );
}

const stepNum: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  width: 20, height: 20, borderRadius: '50%',
  background: 'var(--accent-primary-muted)', color: 'var(--accent-primary-text)',
  fontSize: 11, fontWeight: 700, flexShrink: 0, marginRight: 8, marginTop: 1,
};

function DnsSteps() {
  return (
    <ol style={{ listStyle: 'none', padding: 0, margin: '0 0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <li style={{ display: 'flex', alignItems: 'flex-start', fontSize: 12, color: 'var(--text-secondary)' }}>
        <span style={stepNum}>1</span>
        <span><strong>Log in to your DNS provider</strong> — this is where your domain&apos;s DNS records are managed. Common providers: Cloudflare, GoDaddy, Namecheap, AWS Route 53, Google Domains, Hover.</span>
      </li>
      <li style={{ display: 'flex', alignItems: 'flex-start', fontSize: 12, color: 'var(--text-secondary)' }}>
        <span style={stepNum}>2</span>
        <span><strong>Add a new TXT record.</strong> In the record type dropdown, select <strong>TXT</strong>. Fill in the record name and value shown below.</span>
      </li>
      <li style={{ display: 'flex', alignItems: 'flex-start', fontSize: 12, color: 'var(--text-secondary)' }}>
        <span style={stepNum}>3</span>
        <span><strong>Wait for DNS propagation</strong> — this typically takes 5–15 minutes, but can take up to 2 hours depending on your provider.</span>
      </li>
      <li style={{ display: 'flex', alignItems: 'flex-start', fontSize: 12, color: 'var(--text-secondary)' }}>
        <span style={stepNum}>4</span>
        <span>Click <strong>Check Verification</strong> once the record is live.</span>
      </li>
    </ol>
  );
}

export function DnsTxtVerificationMethod({ challenge, onVerify, working, actionError, actionMessage, targetHost, lastChecked, onSwitchMethod, onRegenerate }: Props) {
  const [checkedLabel, setCheckedLabel] = useState<string>('');

  useEffect(() => {
    function update() {
      if (!lastChecked) { setCheckedLabel(''); return; }
      const secs = Math.floor((Date.now() - lastChecked.getTime()) / 1000);
      if (secs < 10) setCheckedLabel('just now');
      else if (secs < 60) setCheckedLabel(`${secs}s ago`);
      else setCheckedLabel(`${Math.floor(secs / 60)} min ago`);
    }
    update();
    const t = setInterval(update, 10000);
    return () => clearInterval(t);
  }, [lastChecked]);

  const recordValue = challenge.token_secret ? `ptk-verification=${challenge.token_secret}` : '';

  const shortName = challenge.expected_record_name
    ? challenge.expected_record_name.replace(new RegExp('\\.?' + escapeRegExp(targetHost) + '$'), '')
    : '';

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
      <DnsSteps />

      {/* Fix 4: Record type visual anchor */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Record type
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ background: 'var(--accent-primary)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, padding: '2px 10px', borderRadius: 6 }}>
            TXT
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Select &quot;TXT&quot; in the record type dropdown</span>
        </span>
      </div>

      {/* Fix 3: Record name + provider format note */}
      <CopyLine label="Record name" value={challenge.expected_record_name} ariaLabel="Copy record name" />
      {shortName && shortName !== challenge.expected_record_name && (
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: -6, marginBottom: 10, lineHeight: 1.5 }}>
          <strong>Cloudflare, GoDaddy, Namecheap</strong> and most registrars auto-append your domain —
          if yours does this, enter only:{' '}
          <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-elevated)', padding: '1px 4px', borderRadius: 3 }}>{shortName}</code>
        </p>
      )}

      {/* Record value — only copyable when token_secret is present */}
      <div style={{ marginBottom: 14 }}>
        {challenge.token_secret ? (
          <CopyLine label="Record value" value={recordValue} ariaLabel="Copy record value" />
        ) : (
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Record value</div>
            <div role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 12px', background: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', borderRadius: 'var(--radius-sm)', fontSize: 12, color: 'var(--sev-medium-text)' }}>
              <AlertCircle aria-hidden="true" size={13} style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ flex: 1 }}>
                <div style={{ marginBottom: onRegenerate ? 8 : 0 }}>
                  The token is only shown once at creation. To get a new copyable token, regenerate the challenge.
                </div>
                {onRegenerate && (
                  <button
                    onClick={onRegenerate}
                    disabled={working}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: working ? 'not-allowed' : 'pointer', fontSize: 11, fontWeight: 600, opacity: working ? 0.7 : 1 }}
                  >
                    {working ? <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true" /> : <RefreshCw size={11} aria-hidden="true" />}
                    Regenerate challenge
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, marginBottom: 0 }}>
          Tip: Set TTL to <strong>300</strong> (5 minutes) or the minimum your provider allows — this speeds up propagation.
        </p>
      </div>

      {/* Verify button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
        <button
          onClick={onVerify}
          disabled={working}
          aria-busy={working}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]"
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: working ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 600, opacity: working ? 0.7 : 1 }}
        >
          {working ? <Loader2 aria-hidden="true" size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw aria-hidden="true" size={13} />}
          Check Verification
        </button>
      </div>

      {/* Fix 6: Last checked timestamp */}
      {checkedLabel && (
        <p style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
          {working && <Loader2 size={10} style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true" />}
          Last checked: {checkedLabel}
        </p>
      )}

      {/* Translated error (actionError) — Fix 1: raw challenge.error_message removed */}
      {actionError && (
        <div role="alert" style={{ marginTop: 10, fontSize: 12, color: 'var(--sev-high-text)', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
          <AlertCircle aria-hidden="true" size={12} style={{ flexShrink: 0, marginTop: 1 }} />
          {actionError}
        </div>
      )}

      {/* Fix 7: Switch method suggestion after 3+ failed attempts */}
      {actionError && challenge.attempts >= 3 && onSwitchMethod && (
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
          Having trouble?{' '}
          <button
            onClick={onSwitchMethod}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{ color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: 12, textDecoration: 'underline' }}
          >
            Switch to HTTP File verification →
          </button>
        </p>
      )}

      {actionMessage && (
        <div style={{ marginTop: 10, fontSize: 12, color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <CheckCircle aria-hidden="true" size={12} />
          {actionMessage}
        </div>
      )}
    </div>
  );
}
