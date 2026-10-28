'use client';
// src/features/targets/components/HttpFileVerificationMethod.tsx
// HTTP Well-Known challenge detail view — steps, file URL + token copy, verify action.

import React, { useState, useEffect } from 'react';
import { RefreshCw, Loader2, AlertCircle, CheckCircle, Copy } from 'lucide-react';
import type { OwnershipChallenge } from '../services/targets.service';

interface Props {
  challenge: OwnershipChallenge;
  onVerify: () => void;
  working: boolean;
  actionError: string | null;
  actionMessage: string | null;
  lastChecked?: Date | null;
  onSwitchMethod?: () => void;
  onRegenerate?: () => void;
}

export function translateHttpError(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes('status 404'))
    return 'The verification file was not found at the expected HTTPS URL. Check that the file exists at the correct path and is publicly accessible over HTTPS.';
  if (m.includes('ssl certificate') || m.includes('ssl handshake') || m.includes('tls'))
    return 'The HTTPS endpoint could not be reached due to a TLS/certificate error. Ensure the site has a valid, publicly trusted TLS certificate.';
  if (m.includes('tcp connection') || m.includes('connection refused') || m.includes('connection error'))
    return 'Could not connect to the server over HTTPS. Ensure the site is publicly reachable and port 443 is open.';
  if (m.includes('redirect'))
    return 'The server redirected the request. The file must be served directly at the HTTPS URL with no redirects.';
  if (m.includes('mismatch') || m.includes('token content'))
    return 'The file contents do not match the expected token. Ensure the file contains exactly the token value with no extra whitespace or encoding.';
  if (m.includes('empty response'))
    return 'The server returned an empty response. Ensure the file contains the token and is served with HTTP 200.';
  if (!m.includes('traceback') && !m.includes('at line') && raw.length < 200) return raw;
  return 'HTTP file verification failed. Check that the file is accessible at the correct HTTPS URL and try again.';
}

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

export function HttpFileVerificationMethod({
  challenge, onVerify, working, actionError, actionMessage,
  lastChecked, onSwitchMethod, onRegenerate,
}: Props) {
  const [checkedLabel, setCheckedLabel] = useState('');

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

  // Display-only HTTPS URL shown for user guidance; the backend verifier connects directly to host IP.
  const displayUrl = `https://${challenge.canonical_host}/.well-known/ptk-challenge/${challenge.id}`;
  const hasToken   = !!challenge.token_secret;
  const tokenValue = hasToken ? challenge.token_secret! : '';
  const lastError  = challenge.error_message ? translateHttpError(challenge.error_message) : null;

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>

      {/* Steps */}
      <ol style={{ listStyle: 'none', padding: 0, margin: '0 0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <li style={{ display: 'flex', alignItems: 'flex-start', fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={stepNum}>1</span>
          <span><strong>Access your web server</strong> — log in to the hosting panel or server where <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-elevated)', padding: '1px 4px', borderRadius: 3 }}>{challenge.canonical_host}</code> is hosted.</span>
        </li>
        <li style={{ display: 'flex', alignItems: 'flex-start', fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={stepNum}>2</span>
          <span><strong>Create a plain-text file</strong> with no file extension. The file must contain exactly the token value shown below — no extra spaces, newlines, or encoding.</span>
        </li>
        <li style={{ display: 'flex', alignItems: 'flex-start', fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={stepNum}>3</span>
          <span><strong>Upload the file</strong> to the exact HTTPS path shown below. The URL must be publicly reachable — no login required, no redirects.</span>
        </li>
        <li style={{ display: 'flex', alignItems: 'flex-start', fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={stepNum}>4</span>
          <span>Click <strong>Check Verification</strong>. The server must return <strong>HTTP 200</strong> with the exact token as the response body.</span>
        </li>
      </ol>

      {/* HTTPS URL */}
      <CopyLine label="HTTPS file URL" value={displayUrl} ariaLabel="Copy verification file URL" />
      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: -6, marginBottom: 12, lineHeight: 1.5 }}>
        Place the file at this path on your server. Most platforms use a <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-elevated)', padding: '1px 4px', borderRadius: 3 }}>.well-known/</code> directory in the web root.
      </p>

      {/* File contents — token or lost-token warning */}
      <div style={{ marginBottom: 14 }}>
        {hasToken ? (
          <CopyLine label="File contents (exact token)" value={tokenValue} ariaLabel="Copy token value" />
        ) : (
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>File contents (exact token)</div>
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

        {/* File requirements tip */}
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, marginBottom: 0, lineHeight: 1.5 }}>
          The file must contain <strong>only the token value</strong> — no HTML, no BOM, no trailing newline. Content-type <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-elevated)', padding: '1px 4px', borderRadius: 3 }}>text/plain</code> is recommended.
        </p>
      </div>

      {/* Cached challenge error */}
      {lastError && (
        <div role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', background: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', borderRadius: 'var(--radius-sm)', marginBottom: 12, fontSize: 12, color: 'var(--sev-medium-text)' }}>
          <AlertCircle aria-hidden="true" size={13} style={{ flexShrink: 0, marginTop: 1 }} />
          {lastError}
        </div>
      )}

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

      {/* Last checked timestamp */}
      {checkedLabel && (
        <p style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
          {working && <Loader2 size={10} style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true" />}
          Last checked: {checkedLabel}
        </p>
      )}

      {/* Action error — now handled by dialog in parent; shown here only for non-verify errors */}
      {actionError && (
        <div role="alert" style={{ marginTop: 10, fontSize: 12, color: 'var(--sev-high-text)', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
          <AlertCircle aria-hidden="true" size={12} style={{ flexShrink: 0, marginTop: 1 }} />
          {actionError}
        </div>
      )}

      {/* Switch suggestion after 3+ failed attempts */}
      {actionError && challenge.attempts >= 3 && onSwitchMethod && (
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
          Having trouble?{' '}
          <button
            onClick={onSwitchMethod}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            style={{ color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: 12, textDecoration: 'underline' }}
          >
            Switch to DNS TXT verification →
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
