'use client';
// src/features/targets/components/OwnershipVerificationPanel.tsx
// Ownership verification wizard panel — DNS or HTTP challenge flow.

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ShieldCheck, ShieldX, Globe, FileText, RefreshCw, Trash2, Copy, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { targetsService } from '../services/targets.service';
import type { OwnershipChallenge, ChallengeType, VerificationStatusResponse } from '../services/targets.service';

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
    targetId: string;
    targetHost: string;
    initialStatus?: VerificationStatusResponse | null;
    onVerified?: () => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)', fontSize: 12 };

function CopyLine({ label, value }: { label: string; value: string }) {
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
                <span style={{ ...mono, flex: 1, wordBreak: 'break-all', color: 'var(--text-primary)' }}>{value}</span>
                <button
                    onClick={copy}
                    title="Copy"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: copied ? 'var(--status-success)' : 'var(--text-muted)', padding: 2, display: 'flex', alignItems: 'center', flexShrink: 0 }}
                >
                    {copied ? <CheckCircle size={13} /> : <Copy size={13} />}
                </button>
            </div>
        </div>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function OwnershipVerificationPanel({ targetId, targetHost, initialStatus, onVerified }: Props) {
    const [status, setStatus]     = useState<VerificationStatusResponse | null>(initialStatus ?? null);
    const [loading, setLoading]   = useState(!initialStatus);
    const [working, setWorking]   = useState(false);
    const [error, setError]       = useState<string | null>(null);
    const [message, setMessage]   = useState<string | null>(null);
    const pollRef                 = useRef<ReturnType<typeof setInterval> | null>(null);

    // ── Load status on mount ──────────────────────────────────────────────────
    const fetchStatus = useCallback(async () => {
        try {
            const s = await targetsService.getVerificationStatus(targetId);
            setStatus(s);
            return s;
        } catch {
            setError('Failed to load verification status.');
            return null;
        }
    }, [targetId]);

    useEffect(() => {
        if (!initialStatus) {
            setLoading(true);
            fetchStatus().finally(() => setLoading(false));
        }
    }, [initialStatus, fetchStatus]);

    // ── Poll when a PENDING challenge is active ───────────────────────────────
    useEffect(() => {
        const isPending = status?.latest_challenge?.status === 'PENDING';
        if (isPending && !pollRef.current) {
            pollRef.current = setInterval(async () => {
                const s = await fetchStatus();
                if (s?.is_verified || s?.latest_challenge?.status !== 'PENDING') {
                    if (pollRef.current) clearInterval(pollRef.current);
                    pollRef.current = null;
                    if (s?.is_verified && onVerified) onVerified();
                }
            }, 5000);
        }
        return () => {
            if (pollRef.current) {
                clearInterval(pollRef.current);
                pollRef.current = null;
            }
        };
    }, [status, fetchStatus, onVerified]);

    // ── Actions ───────────────────────────────────────────────────────────────
    const handleCreateChallenge = async (type: ChallengeType) => {
        setWorking(true); setError(null); setMessage(null);
        try {
            const res = await targetsService.createVerificationChallenge(targetId, type);
            // Backend returns a flat response; map to OwnershipChallenge for local state
            const ch: OwnershipChallenge = {
                id:                   res.challenge_id,
                target_id:            res.target_id,
                org_id:               '',
                canonical_host:       res.canonical_host,
                challenge_type:       res.challenge_type,
                token_secret:         res.token_secret,
                expected_record_name: res.expected_record_name ?? '',
                status:               'PENDING',
                attempts:             0,
                max_attempts:         10,
                created_at:           new Date().toISOString(),
                expires_at:           res.expires_at,
                verified_at:          null,
                error_message:        null,
            };
            setStatus({ is_verified: false, verified_at: null, verification_method: null, latest_challenge: ch });
        } catch (e: unknown) {
            const msg = (e as { response?: { data?: { message?: string; detail?: string } } })?.response?.data?.message
                ?? (e as { response?: { data?: { message?: string; detail?: string } } })?.response?.data?.detail
                ?? 'Failed to create challenge.';
            setError(msg);
        } finally {
            setWorking(false);
        }
    };

    const handleVerify = async () => {
        setWorking(true); setError(null); setMessage(null);
        try {
            await targetsService.verifyChallenge(targetId);
            const s = await fetchStatus();
            if (s?.is_verified) {
                setMessage('Ownership verified successfully.');
                if (onVerified) onVerified();
            } else {
                const ch = s?.latest_challenge;
                if (ch?.status === 'EXHAUSTED') setError('Maximum attempts exceeded. Create a new challenge.');
                else if (ch?.status === 'EXPIRED') setError('Challenge expired. Create a new challenge.');
                else setError(ch?.error_message ?? 'Verification check failed. Ensure the record is in place and try again.');
            }
        } catch (e: unknown) {
            const msg = (e as { response?: { data?: { message?: string; detail?: string } } })?.response?.data?.message
                ?? (e as { response?: { data?: { message?: string; detail?: string } } })?.response?.data?.detail
                ?? 'Verification failed.';
            setError(msg);
        } finally {
            setWorking(false);
        }
    };

    const handleRevoke = async () => {
        if (!confirm(`Revoke ownership verification for ${targetHost}? Scans will be blocked until reverified.`)) return;
        setWorking(true); setError(null); setMessage(null);
        try {
            await targetsService.invalidateVerification(targetId);
            await fetchStatus();
            setMessage('Verification revoked.');
        } catch {
            setError('Failed to revoke verification.');
        } finally {
            setWorking(false);
        }
    };

    // ── Render ────────────────────────────────────────────────────────────────

    const card: React.CSSProperties = {
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        padding: '20px 24px',
        maxWidth: 640,
    };

    if (loading) return (
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 13 }}>
                <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                Loading verification status…
            </div>
        </div>
    );

    const challenge: OwnershipChallenge | null = status?.latest_challenge ?? null;
    const isPending   = challenge?.status === 'PENDING';
    const isExpired   = challenge?.status === 'EXPIRED' || challenge?.status === 'EXHAUSTED' || challenge?.status === 'REVOKED';
    const isVerified  = status?.is_verified ?? false;

    // ── Step 3: Verified ──────────────────────────────────────────────────────
    if (isVerified) return (
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ShieldCheck size={20} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
                    <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>Ownership Verified</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {status?.verification_method && <span style={{ marginRight: 8 }}>Method: <strong>{status.verification_method.replace('_', ' ')}</strong></span>}
                            {status?.verified_at && <span>on {new Date(status.verified_at).toLocaleDateString()}</span>}
                        </div>
                    </div>
                </div>
                <button
                    onClick={handleRevoke}
                    disabled={working}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: working ? 'not-allowed' : 'pointer', color: 'var(--text-muted)', fontSize: 12 }}
                >
                    <Trash2 size={13} />
                    Revoke
                </button>
            </div>
            {message && <div style={{ marginTop: 12, fontSize: 12, color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle size={12} />{message}</div>}
            {error   && <div style={{ marginTop: 12, fontSize: 12, color: 'var(--sev-high-text)', display: 'flex', alignItems: 'center', gap: 6 }}><AlertCircle size={12} />{error}</div>}
        </div>
    );

    // ── Step 2: PENDING challenge ─────────────────────────────────────────────
    if (challenge && isPending) {
        const isDns  = challenge.challenge_type === 'DNS_TXT';
        return (
            <div style={card}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                    {isDns ? <Globe size={16} style={{ color: 'var(--accent-primary)' }} /> : <FileText size={16} style={{ color: 'var(--accent-primary)' }} />}
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {isDns ? 'DNS TXT Verification' : 'HTTP File Verification'}
                    </span>
                    <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>
                        {challenge.attempts}/{challenge.max_attempts} attempts
                        {' · '}expires {new Date(challenge.expires_at).toLocaleDateString()}
                    </span>
                </div>

                {isDns ? (
                    <>
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                            Add the following TXT record to your DNS and then click <strong>Check Verification</strong>.
                        </p>
                        <CopyLine label="Record name" value={challenge.expected_record_name} />
                        <CopyLine label="Record value" value={
                            challenge.token_secret
                                ? `ptk-verification=${challenge.token_secret}`
                                : '(token visible only at creation — create a new challenge if needed)'
                        } />
                    </>
                ) : (
                    <>
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                            Create a file at the path below containing exactly the token value, then click <strong>Check Verification</strong>.
                        </p>
                        <CopyLine label="File path" value={`http://${challenge.canonical_host}/.well-known/ptk-challenge/${challenge.id}`} />
                        <CopyLine label="File contents" value={challenge.token_secret ?? '(token visible only at creation — create a new challenge if needed)'} />
                    </>
                )}

                {challenge.error_message && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', marginBottom: 12, fontSize: 12, color: 'var(--sev-high-text)' }}>
                        <AlertCircle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                        {challenge.error_message}
                    </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                    <button
                        onClick={handleVerify}
                        disabled={working}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: working ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 600, opacity: working ? 0.7 : 1 }}
                    >
                        {working ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw size={13} />}
                        Check Verification
                    </button>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Auto-checks every 5 s</span>
                </div>

                {error   && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--sev-high-text)', display: 'flex', alignItems: 'center', gap: 6 }}><AlertCircle size={12} />{error}</div>}
                {message && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle size={12} />{message}</div>}
            </div>
        );
    }

    // ── Step 1: No active challenge (or expired/revoked) ──────────────────────
    return (
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <ShieldX size={16} style={{ color: 'var(--sev-medium-text)' }} />
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Target Not Verified</span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16, maxWidth: 500 }}>
                Verify ownership of <strong style={{ fontFamily: 'var(--font-mono)' }}>{targetHost}</strong> before scanning.
                Choose a verification method:
            </p>

            {isExpired && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 10px', background: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', borderRadius: 'var(--radius-sm)', marginBottom: 14, fontSize: 12, color: 'var(--sev-medium-text)' }}>
                    <AlertCircle size={12} />
                    Previous challenge {challenge?.status?.toLowerCase()}. Start a new one below.
                </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                    onClick={() => handleCreateChallenge('DNS_TXT')}
                    disabled={working}
                    style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: working ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', opacity: working ? 0.7 : 1 }}
                >
                    {working ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Globe size={13} />}
                    Verify via DNS TXT
                </button>
                <button
                    onClick={() => handleCreateChallenge('HTTP_WELL_KNOWN')}
                    disabled={working}
                    style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: working ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', opacity: working ? 0.7 : 1 }}
                >
                    {working ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <FileText size={13} />}
                    Verify via HTTP File
                </button>
            </div>

            {error && <div style={{ marginTop: 12, fontSize: 12, color: 'var(--sev-high-text)', display: 'flex', alignItems: 'center', gap: 6 }}><AlertCircle size={12} />{error}</div>}
        </div>
    );
}
