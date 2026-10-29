'use client';
// src/app/dashboard/targets/[id]/ScanButton.tsx

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Play, ChevronDown } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { getPreset } from '@/components/new-scan/components/PresetPicker';
import PresetModal from '@/components/scans/PresetModal';
import { useToast } from '@/contexts/toast-context';
import { extractApiError, extractApiErrorDetails } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';

interface ScanButtonProps {
    targetHost: string;
    targetId: string;
    isGroup: boolean;
    isVerified: boolean;
    childHosts: string[];
    childCount: number;
    defaultPreset: string | null;
    onPresetSaved: (preset: string) => void;
}

export function ScanButton({
    targetHost, targetId, isGroup, isVerified, childHosts, childCount, defaultPreset, onPresetSaved,
}: ScanButtonProps) {
    const router = useRouter();
    const toast = useToast();
    const [showModal, setShowModal] = useState(false);
    const [scanning,  setScanning]  = useState(false);

    const hasPreset = !!defaultPreset && defaultPreset !== 'custom';
    const presetLabel = hasPreset ? (getPreset(defaultPreset!)?.label ?? defaultPreset) : null;

    // Only the 'adaptive' preset requires ownership verification.
    const presetNeedsOwnership = defaultPreset === 'adaptive';
    const blockedByOwnership   = presetNeedsOwnership && !isVerified;

    const handleOneClick = useCallback(async () => {
        if (!hasPreset || isGroup) { setShowModal(true); return; }
        if (presetNeedsOwnership && !isVerified) {
            toast.error(
                'The Adaptive AI preset requires ownership verification. Verify this target first.',
                undefined,
            );
            return;
        }
        if (scanning) return;
        setScanning(true);
        try {
            const res = await ptkClient.post(`/api/v2/targets/${targetId}/scan`, {
                preset: defaultPreset,
            });
            const data = res.data?.data ?? res.data;
            const scanId = data?.scan_id ?? data?.id ?? res.data?.scan_id ?? res.data?.id;
            const bulkId = data?.bulk_scan_id ?? res.data?.bulk_scan_id;
            const mode = data?.mode ?? res.data?.mode;

            if (mode === 'group' || (isGroup && (bulkId || scanId))) {
                router.push(`/dashboard/scans/bulk/${bulkId ?? scanId}`);
            } else if (scanId) {
                router.push(`/dashboard/scans/${scanId}`);
            } else {
                router.push('/dashboard/scans');
            }
            onPresetSaved(defaultPreset!);
        } catch (err) {
            setScanning(false);
            const msg = extractApiError(err, 'Failed to launch quick scan.');
            const details = extractApiErrorDetails(err);
            logger.error('[ScanButton] One-click scan launch failed', { targetId, defaultPreset, error: details });
            toast.error(msg, undefined, details.request_id ?? undefined);
            setShowModal(true);
        }
    }, [hasPreset, isGroup, targetId, defaultPreset, router, onPresetSaved, scanning, toast]);

    if (isGroup) {
        return (
            <>
                <button
                    onClick={() => setShowModal(true)}
                    disabled={childCount === 0}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '7px 14px',
                        fontSize: 11, fontWeight: 600,
                        color: childCount === 0 ? 'var(--text-muted)' : 'var(--text-inverse)',
                        backgroundColor: childCount === 0 ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                        border: `1px solid ${childCount === 0 ? 'var(--border-default)' : 'var(--accent-primary)'}`,
                        borderRadius: 'var(--radius-sm)',
                        cursor: childCount === 0 ? 'not-allowed' : 'pointer',
                        opacity: childCount === 0 ? 0.5 : 1,
                        transition: 'all 0.15s',
                        minHeight: 34,
                        whiteSpace: 'nowrap',
                        fontFamily: 'var(--font-sans)',
                    }}
                    onMouseEnter={e => { if (childCount > 0) (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
                    onMouseLeave={e => { if (childCount > 0) (e.currentTarget as HTMLElement).style.opacity = '1'; }}>
                    <Play size={11} />
                    Scan {childCount > 0 ? `${childCount}` : ''}
                    <ChevronDown size={11} />
                </button>

                {showModal && (
                    <PresetModal
                        targetHost={targetHost} targetId={targetId}
                        isGroup={true} childHosts={childHosts} childCount={childCount}
                        onClose={() => setShowModal(false)}
                        onLaunched={onPresetSaved}
                    />
                )}
            </>
        );
    }

    return (
        <>
            <div className="inline-flex items-stretch rounded-xl overflow-hidden border border-[var(--accent-primary)] shadow-xs flex-shrink-0 h-11">
                <button
                    type="button"
                    onClick={handleOneClick}
                    disabled={scanning || blockedByOwnership}
                    title={blockedByOwnership ? 'Adaptive AI requires ownership verification first' : undefined}
                    aria-label={scanning ? 'Launching scan…' : (blockedByOwnership ? 'Ownership verification required for Adaptive AI' : undefined)}
                    className="inline-flex items-center gap-2 px-4 text-xs sm:text-sm font-bold text-[var(--text-inverse)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
                >
                    {scanning ? (
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-transparent border-t-white animate-spin flex-shrink-0" />
                    ) : (
                        <Play size={14} className="fill-current" />
                    )}
                    <span>{scanning ? 'Launching…' : (hasPreset ? presetLabel : 'Scan Now')}</span>
                </button>

                <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    disabled={false}
                    title="Change preset"
                    className="inline-flex items-center justify-center px-2.5 text-[var(--text-inverse)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] border-l border-white/20 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <ChevronDown size={14} />
                </button>
            </div>

            {showModal && (
                <PresetModal
                    targetHost={targetHost} targetId={targetId}
                    isGroup={false} childHosts={[]} childCount={1}
                    onClose={() => setShowModal(false)}
                    onLaunched={onPresetSaved}
                />
            )}
        </>
    );
}
