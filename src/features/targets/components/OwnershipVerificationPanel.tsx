'use client';
// src/features/targets/components/OwnershipVerificationPanel.tsx
// Orchestrator: state machine, API calls, challenge lifecycle, method switching.
// All view logic is delegated to sub-components.

import React, { useReducer, useEffect, useCallback, useRef } from 'react';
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
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { safeText } from '../intelligence/safe-text';
import { useButtonFx } from './useOwnershipMotion';
import { ownershipReducer, createInitialOwnershipState, translateError } from './useOwnershipReducer';
import './ownership-panel.css';

interface Props {
  targetId: string;
  targetHost: string;
  initialStatus?: VerificationStatusResponse | null;
  onVerified?: () => void;
  onRevoked?: () => void;
}

export function OwnershipVerificationPanel({ targetId, targetHost, initialStatus, onVerified, onRevoked }: Props) {
  const [state, dispatch] = useReducer(ownershipReducer, initialStatus, createInitialOwnershipState);

  const {
    status, loading, working, error, message, showErrorDialog,
    showRevokeConfirm, revoking, switchPendingTo, history, historyLoading, lastCheckedAt,
  } = state;

  const setStatus = useCallback((s: VerificationStatusResponse | null) => dispatch({ type: 'SET_STATUS', payload: s }), []);
  const setLoading = useCallback((l: boolean) => dispatch({ type: 'SET_LOADING', payload: l }), []);
  const setWorking = useCallback((w: boolean) => dispatch({ type: 'SET_WORKING', payload: w }), []);
  const setError = useCallback((e: string | null) => dispatch({ type: 'SET_ERROR', payload: e }), []);
  const setMessage = useCallback((m: string | null) => dispatch({ type: 'SET_MESSAGE', payload: m }), []);
  const setShowErrorDialog = useCallback((v: boolean) => dispatch({ type: 'SET_SHOW_ERROR_DIALOG', payload: v }), []);
  const setShowRevokeConfirm = useCallback((v: boolean) => dispatch({ type: 'SET_SHOW_REVOKE_CONFIRM', payload: v }), []);
  const setRevoking = useCallback((r: boolean) => dispatch({ type: 'SET_REVOKING', payload: r }), []);
  const setSwitchPendingTo = useCallback((t: ChallengeType | null) => dispatch({ type: 'SET_SWITCH_PENDING_TO', payload: t }), []);
  const setHistory = useCallback((h: ChallengeHistoryItem[]) => dispatch({ type: 'SET_HISTORY', payload: h }), []);
  const setHistoryLoading = useCallback((l: boolean) => dispatch({ type: 'SET_HISTORY_LOADING', payload: l }), []);
  const setLastCheckedAt = useCallback((d: Date | null) => dispatch({ type: 'SET_LAST_CHECKED_AT', payload: d }), []);

  const confirmFx = useButtonFx<HTMLButtonElement>();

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
      await fetchStatus();
    }
    finally { setWorking(false); }
  };

  const handleRevoke = () => setShowRevokeConfirm(true);

  const handleRecheck = async () => {
    setWorking(true);
    setError(null);
    setMessage(null);
    setShowErrorDialog(false);
    try {
      await targetsService.recheckVerification(targetId);
      const s = await fetchStatus();
      if (s?.is_verified) {
        setLastCheckedAt(new Date());
        setMessage('Ownership confirmed. Verification record is active.');
      }
    } catch (e: unknown) {
      const msg = extractApiError(e, 'Verification check failed. Ownership has been revoked.');
      setError(msg);
      setShowErrorDialog(true);
      await fetchStatus();
    } finally {
      setWorking(false);
    }
  };

  const handleRevokeConfirmed = async () => {
    setRevoking(true); setError(null); setMessage(null);
    try {
      await targetsService.invalidateVerification(targetId);
      await fetchStatus();
      setMessage('Verification revoked.');
      setShowRevokeConfirm(false);
      if (onRevoked) onRevoked();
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
    <div className="ovp-loading" role="status">
      <Loader2 aria-hidden="true" size={14} className="ovp-spin" />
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
    <div className="ovp-root">
      <OwnershipHero
        status={heroStatus}
        hostname={targetHost}
        methodName={methodName}
        verifiedAt={status?.verified_at}
        verifiedBy={undefined}
        lastCheckedAt={lastCheckedAt}
        onRevoke={isVerified ? handleRevoke : undefined}
        revoking={revoking}
        onRecheck={isVerified ? handleRecheck : undefined}
        rechecking={working}
      />

      {/* Compact persistent banner — shown after error dialog is dismissed */}
      {error && !showErrorDialog && (
        <div role="status" className="ovp-error-banner">
          <div className="ovp-error-dot" />
          <span className="ovp-error-text">
            <strong>Last check failed</strong>
            <span>
              {' — '}{safeText(error.length > 80 ? error.slice(0, 80) + '…' : error, 100)}
            </span>
          </span>
          <button type="button" className="ovp-btn-ghost focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]" onClick={() => setShowErrorDialog(true)}>
            View details
          </button>
        </div>
      )}
      {message && (
        <div role="status" aria-live="polite" className="ovp-message">{safeText(message, 200)}</div>
      )}

      {!isVerified && !isPending && (
        <div className="ovp-grid">
          <MethodSelectionCard onSelect={handleCreateChallenge} working={working} expiredStatus={isExpired ? challenge?.status : null} />
          <WhatThisUnlocksCard />
        </div>
      )}

      {!isVerified && isPending && challenge && (
        <>
          {switchPendingTo !== null && (
            <div className="ovp-confirm">
              <div>
                <strong>Switch to {isDns ? 'HTTP File' : 'DNS TXT Record'}?</strong> The current {methodName} challenge will be revoked.
              </div>
              <div className="ovp-confirm-actions">
                <button type="button" className="ovp-regen ovp-rp focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]" onClick={() => handleCreateChallenge(switchPendingTo)} disabled={working} {...confirmFx}>
                  Confirm Switch
                </button>
                <button type="button" className="ovp-btn-ghost focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]" onClick={() => setSwitchPendingTo(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          <OwnershipChallengeDetails
            challenge_type={challenge.challenge_type}
            attempts={challenge.attempts}
            max_attempts={challenge.max_attempts}
            expires_at={challenge.expires_at}
            created_at={challenge.created_at}
            created_by={undefined}
            onSwitchMethod={() => setSwitchPendingTo(isDns ? 'HTTP_WELL_KNOWN' : 'DNS_TXT')}
            switchDisabled={working}
            onExpired={() => { fetchStatus(); }}
          />
          <div className="ovp-grid">
            {isDns
              ? <DnsTxtVerificationMethod challenge={challenge} onVerify={handleVerify} working={working} actionError={null} actionMessage={message} targetHost={targetHost} lastChecked={lastCheckedAt} onSwitchMethod={() => setSwitchPendingTo('HTTP_WELL_KNOWN')} onRegenerate={() => handleRegenerate('DNS_TXT')} />
              : <HttpFileVerificationMethod challenge={challenge} onVerify={handleVerify} working={working} actionError={null} actionMessage={message} lastChecked={lastCheckedAt} onSwitchMethod={() => setSwitchPendingTo('DNS_TXT')} onRegenerate={() => handleRegenerate('HTTP_WELL_KNOWN')} />}
          </div>
        </>
      )}

      {isVerified && (
        <OwnershipHistory challenges={history} loading={historyLoading} />
      )}

      <ActionConfirmModal
        open={showRevokeConfirm}
        onOpenChange={setShowRevokeConfirm}
        intent="danger"
        animation="shield-break"
        title="Revoke Ownership Verification?"
        description={`This will remove verified ownership of ${safeText(targetHost)}.`}
        consequences={[
          { icon: 'lose', text: 'Ownership verification will be removed for this target' },
          { icon: 'lose', text: 'All scans will be blocked immediately until you re-verify' },
          { icon: 'gain', text: 'You can re-verify at any time using DNS TXT or HTTP File' },
        ]}
        confirmLabel="Revoke"
        cancelLabel="Keep Verified"
        loading={revoking}
        error={showRevokeConfirm && error ? safeText(error, 200) : undefined}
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
