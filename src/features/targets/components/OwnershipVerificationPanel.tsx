'use client';
// src/features/targets/components/OwnershipVerificationPanel.tsx
// Orchestrator: state machine, API calls, challenge lifecycle, method switching.
// All view logic is delegated to sub-components.

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { targetsService } from '../services/targets.service';
import type { OwnershipChallenge, ChallengeType, VerificationStatusResponse } from '../services/targets.service';
import { listOwnershipChallenges } from '../services/targets.ownership-history';
import type { ChallengeHistoryItem } from '../services/targets.ownership-history';
import { extractApiError } from '@/lib/utils/api-error';
import { OwnershipHero } from './OwnershipHero';
import { OwnershipChallengeDetails } from './OwnershipChallengeDetails';
import { OwnershipHistory } from './OwnershipHistory';
import { MethodSelectionCard, WhatThisUnlocksCard } from './MethodSelectionCard';
import { DnsTxtVerificationMethod } from './DnsTxtVerificationMethod';
import { HttpFileVerificationMethod, translateHttpError } from './HttpFileVerificationMethod';
import { OwnershipErrorDialog } from './OwnershipErrorDialog';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

interface Props {
  targetId: string;
  targetHost: string;
  initialStatus?: VerificationStatusResponse | null;
  onVerified?: () => void;
}

function translateDnsError(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes('expired')) return 'This challenge has expired. Create a new one below.';
  if (m.includes('maximum') || m.includes('exhausted')) return 'Maximum verification attempts reached. Create a new challenge.';
  if (m.includes('revoked') || m.includes('not in pending')) return 'This challenge is no longer active. Create a new one.';
  if (m.includes('no matching') || m.includes('no matching txt'))
    return 'No matching DNS TXT record was found. Check that the record is correctly configured and allow a few minutes for DNS propagation.';
  if (m.includes('dns') && m.includes('failed'))
    return 'DNS TXT lookup failed. The record may not have propagated yet — DNS changes can take up to 10 minutes.';
  if (!m.includes('traceback') && !m.includes('at line') && raw.length < 200) return raw;
  return 'DNS verification failed. Check that the TXT record is correctly configured and try again.';
}

function translateError(msg: string, type: ChallengeType): string {
  return type === 'HTTP_WELL_KNOWN' ? translateHttpError(msg) : translateDnsError(msg);
}

export function OwnershipVerificationPanel({ targetId, targetHost, initialStatus, onVerified }: Props) {
  const [status, setStatus]       = useState<VerificationStatusResponse | null>(initialStatus ?? null);
  const [loading, setLoading]     = useState(!initialStatus);
  const [working, setWorking]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [message, setMessage]     = useState<string | null>(null);
  const [showErrorDialog,   setShowErrorDialog]   = useState(false);
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false);
  const [revoking,          setRevoking]          = useState(false);
  const [switchPendingTo, setSwitchPendingTo] = useState<ChallengeType | null>(null);
  const [history, setHistory]     = useState<ChallengeHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);

  const pollRef      = useRef<ReturnType<typeof setInterval> | null>(null);
  const creatingRef  = useRef(false);
  const pollGenRef   = useRef(0);
  const isMountedRef = useRef(true);

  const fetchStatus = useCallback(async (gen?: number) => {
    try {
      const s = await targetsService.getVerificationStatus(targetId);
      if (!isMountedRef.current) return null;
      if (gen === undefined || pollGenRef.current === gen) setStatus(s);
      return s;
    } catch {
      if (!isMountedRef.current) return null;
      if (gen === undefined || pollGenRef.current === gen) setError('Failed to load verification status.');
      return null;
    }
  }, [targetId]);

  useEffect(() => {
    if (!initialStatus) { setLoading(true); fetchStatus().finally(() => { if (isMountedRef.current) setLoading(false); }); }
  }, [initialStatus, fetchStatus]);

  useEffect(() => {
    // Reset on (re)mount — required for React 18 App Router which runs effect cleanup+remount
    // in development Strict Mode. Without this reset isMountedRef stays false after the first
    // cleanup cycle, and the .finally() guard in fetchStatus permanently blocks setLoading(false).
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  useEffect(() => {
    const isPending = status?.latest_challenge?.status === 'PENDING';
    if (isPending && !pollRef.current) {
      pollRef.current = setInterval(async () => {
        const gen = pollGenRef.current;
        const s = await fetchStatus(gen);
        if (pollGenRef.current !== gen) return;
        if (isMountedRef.current) setLastCheckedAt(new Date());
        const terminal = s?.is_verified || (s?.latest_challenge?.status !== 'PENDING' && s?.latest_challenge?.status !== undefined);
        if (terminal) {
          if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
          if (s?.is_verified && onVerified) onVerified();
        }
      }, 5000);
    }
    return () => { if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; } };
  }, [status, fetchStatus, onVerified]);

  useEffect(() => {
    if (!status?.is_verified) return;
    setHistoryLoading(true);
    listOwnershipChallenges(targetId)
      .then(items => { if (isMountedRef.current) setHistory(items); })
      .catch(() => undefined)
      .finally(() => { if (isMountedRef.current) setHistoryLoading(false); });
  }, [status?.is_verified, targetId]);

  const handleCreateChallenge = async (type: ChallengeType) => {
    if (creatingRef.current) return;
    creatingRef.current = true;
    pollGenRef.current += 1;
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    setWorking(true); setError(null); setMessage(null); setSwitchPendingTo(null); setShowErrorDialog(false);
    try {
      const res = await targetsService.createVerificationChallenge(targetId, type);
      const ch: OwnershipChallenge = {
        id: res.challenge_id, target_id: res.target_id, org_id: '',
        canonical_host: res.canonical_host, challenge_type: res.challenge_type,
        token_secret: res.token_secret, expected_record_name: res.expected_record_name ?? '',
        status: 'PENDING', attempts: 0, max_attempts: 10,
        created_at: new Date().toISOString(), expires_at: res.expires_at,
        verified_at: null, error_message: null,
      };
      setStatus({ is_verified: false, verified_at: null, verification_method: null, latest_challenge: ch });
    } catch (e: unknown) {
      setError(extractApiError(e, 'Failed to create challenge.'));
    } finally {
      setWorking(false); creatingRef.current = false;
    }
  };

  const handleVerify = async () => {
    setWorking(true); setError(null); setMessage(null); setShowErrorDialog(false);
    try {
      await targetsService.verifyChallenge(targetId);
      const s = await fetchStatus();
      if (s?.is_verified) { setMessage('Ownership verified successfully.'); if (onVerified) onVerified(); }
      else {
        const ch = s?.latest_challenge;
        let msg: string;
        if (ch?.status === 'EXHAUSTED') msg = 'Maximum verification attempts reached. Create a new challenge.';
        else if (ch?.status === 'EXPIRED') msg = 'This challenge has expired. Create a new challenge below.';
        else if (ch?.status === 'REVOKED') msg = 'This challenge was revoked. Create a new challenge below.';
        else if (ch?.error_message) msg = translateError(ch.error_message, ch.challenge_type as ChallengeType);
        else msg = 'Verification check failed. Ensure the record or file is in place and try again.';
        setError(msg);
        setShowErrorDialog(true);
      }
    } catch (e: unknown) {
      const msg = extractApiError(e, 'Verification failed.');
      setError(msg);
      setShowErrorDialog(true);
    }
    finally { setWorking(false); }
  };

  const handleRevoke = () => setShowRevokeConfirm(true);

  const handleRevokeConfirmed = async () => {
    setRevoking(true); setError(null); setMessage(null);
    try {
      await targetsService.invalidateVerification(targetId);
      await fetchStatus();
      setMessage('Verification revoked.');
      setShowRevokeConfirm(false);
    } catch { setError('Failed to revoke verification.'); }
    finally { setRevoking(false); }
  };

  const handleRegenerate = async (type: ChallengeType) => {
    setWorking(true); setError(null); setMessage(null);
    try {
      await targetsService.invalidateVerification(targetId);
      await handleCreateChallenge(type);
    } catch { setError('Failed to regenerate challenge.'); setWorking(false); }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 13, padding: '12px 0' }}>
      <Loader2 aria-hidden="true" size={14} style={{ animation: 'spin 1s linear infinite' }} />
      Loading verification status…
    </div>
  );

  const challenge: OwnershipChallenge | null = status?.latest_challenge ?? null;
  const isPending  = challenge?.status === 'PENDING';
  const isExpired  = challenge?.status === 'EXPIRED' || challenge?.status === 'EXHAUSTED' || challenge?.status === 'REVOKED';
  const isVerified = status?.is_verified ?? false;
  const isDns      = challenge?.challenge_type === 'DNS_TXT';
  const methodName = isDns ? 'DNS TXT Record' : 'HTTP File';

  const heroStatus = isVerified ? 'verified' : (isPending ? 'pending' : 'unverified');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
      <OwnershipHero
        status={heroStatus}
        hostname={targetHost}
        methodName={methodName}
        verifiedAt={status?.verified_at}
        verifiedBy={undefined}
        lastCheckedAt={lastCheckedAt}
        onRevoke={isVerified ? handleRevoke : undefined}
        revoking={revoking}
      />

      {/* Compact persistent banner — shown after error dialog is dismissed */}
      {error && !showErrorDialog && (
        <div
          role="status"
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 14px',
            background: 'var(--sev-high-bg)',
            border: '1px solid var(--sev-high-border)',
            borderRadius: 'var(--radius-sm)',
            animation: 'ptk-fade-in 0.2s ease',
          }}
        >
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--sev-high-text)', flexShrink: 0,
          }} />
          <span style={{ flex: 1, fontSize: 12, color: 'var(--sev-high-text)', lineHeight: 1.4, minWidth: 0 }}>
            <strong>Last check failed</strong>
            <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
              {' — '}{error.length > 80 ? error.slice(0, 80) + '…' : error}
            </span>
          </span>
          <button
            onClick={() => setShowErrorDialog(true)}
            style={{
              background: 'none',
              border: '1px solid var(--sev-high-border)',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              color: 'var(--sev-high-text)',
              fontSize: 11, fontWeight: 600,
              padding: '3px 10px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            View details
          </button>
        </div>
      )}
      {message && (
        <div role="status" aria-live="polite" style={{ fontSize: 12, color: 'var(--status-success)' }}>{message}</div>
      )}

      {!isVerified && !isPending && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <MethodSelectionCard onSelect={handleCreateChallenge} working={working} expiredStatus={isExpired ? challenge?.status : null} />
          <WhatThisUnlocksCard />
        </div>
      )}

      {!isVerified && isPending && challenge && (
        <>
          {switchPendingTo !== null && (
            <div style={{ padding: '10px 14px', background: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', borderRadius: 'var(--radius-sm)', fontSize: 12, color: 'var(--sev-medium-text)' }}>
              <div style={{ marginBottom: 8 }}>
                <strong>Switch to {isDns ? 'HTTP File' : 'DNS TXT Record'}?</strong> The current {methodName} challenge will be revoked.
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => handleCreateChallenge(switchPendingTo)} disabled={working}
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]"
                  style={{ padding: '5px 12px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                  Confirm Switch
                </button>
                <button onClick={() => setSwitchPendingTo(null)}
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]"
                  style={{ padding: '5px 12px', background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)' }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {isDns
              ? <DnsTxtVerificationMethod challenge={challenge} onVerify={handleVerify} working={working} actionError={null} actionMessage={message} targetHost={targetHost} lastChecked={lastCheckedAt} onSwitchMethod={() => setSwitchPendingTo('HTTP_WELL_KNOWN')} onRegenerate={() => handleRegenerate('DNS_TXT')} />
              : <HttpFileVerificationMethod challenge={challenge} onVerify={handleVerify} working={working} actionError={null} actionMessage={message} lastChecked={lastCheckedAt} onSwitchMethod={() => setSwitchPendingTo('DNS_TXT')} onRegenerate={() => handleRegenerate('HTTP_WELL_KNOWN')} />}
            <OwnershipChallengeDetails
              challenge_type={challenge.challenge_type}
              attempts={challenge.attempts}
              max_attempts={challenge.max_attempts}
              expires_at={challenge.expires_at}
              created_at={challenge.created_at}
              created_by={undefined}
              onSwitchMethod={() => setSwitchPendingTo(isDns ? 'HTTP_WELL_KNOWN' : 'DNS_TXT')}
              switchDisabled={working}
            />
          </div>
        </>
      )}

      {isVerified && (
        <OwnershipHistory challenges={history} loading={historyLoading} />
      )}

      <ConfirmDialog
        open={showRevokeConfirm}
        title="Revoke Ownership Verification?"
        message={`This will remove verified ownership of ${targetHost}.`}
        detail="All scans will be blocked immediately until you re-verify the target."
        confirmLabel="Revoke"
        cancelLabel="Keep Verified"
        variant="warning"
        loading={revoking}
        structuredDetails={{
          target: targetHost,
          whatHappensNext: [
            'Ownership verification will be removed for this target',
            'All scans will be blocked until you re-verify',
            'You can re-verify at any time using DNS TXT or HTTP File',
          ],
        }}
        onConfirm={handleRevokeConfirmed}
        onCancel={() => setShowRevokeConfirm(false)}
      />

      <OwnershipErrorDialog
        isOpen={showErrorDialog}
        error={error ?? ''}
        challengeType={(challenge?.challenge_type as 'DNS_TXT' | 'HTTP_WELL_KNOWN') ?? 'DNS_TXT'}
        onDismiss={() => setShowErrorDialog(false)}
        onSwitchMethod={challenge && !isVerified ? () => { setSwitchPendingTo(isDns ? 'HTTP_WELL_KNOWN' : 'DNS_TXT'); } : undefined}
        onRetry={challenge && !isVerified ? handleVerify : undefined}
      />
    </div>
  );
}
