'use client';
// src/app/dashboard/targets/[id]/ScanButton.tsx

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Play, ChevronDown } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { getPreset } from '@/components/new-scan/components/PresetPicker';
import PresetModal from '@/components/scans/PresetModal';

interface ScanButtonProps {
    targetHost: string;
    targetId: string;
    isGroup: boolean;
    childHosts: string[];
    childCount: number;
    defaultPreset: string | null;
    onPresetSaved: (preset: string) => void;
}

export function ScanButton({
    targetHost, targetId, isGroup, childHosts, childCount, defaultPreset, onPresetSaved,
}: ScanButtonProps) {
    const router = useRouter();
    const [showModal, setShowModal] = useState(false);
    const [scanning,  setScanning]  = useState(false);

    const hasPreset = !!defaultPreset && defaultPreset !== 'custom';
    const presetLabel = hasPreset ? (getPreset(defaultPreset!)?.label ?? defaultPreset) : null;

    const handleOneClick = useCallback(async () => {
        if (!hasPreset || isGroup) { setShowModal(true); return; }
        if (scanning) return;
        setScanning(true);
        try {
            const res = await ptkClient.post(`/api/v1/targets/${targetId}/scan`, {
                preset: defaultPreset,
            });
            const data = res.data;
            if (data?.mode === 'group') {
                router.push(`/dashboard/scans/bulk/${data.bulk_scan_id}`);
            } else {
                const scanId = data?.scan_id ?? data?.id;
                const bulkId = data?.bulk_scan_id;
                if (bulkId) {
                    router.push(`/dashboard/scans/bulk/${bulkId}`);
                } else if (scanId) {
                    router.push(`/dashboard/scans/${scanId}`);
                } else {
                    router.push('/dashboard/scans');
                }
            }
            onPresetSaved(defaultPreset!);
        } catch {
            setScanning(false);
            setShowModal(true);
        }
    }, [hasPreset, isGroup, targetId, defaultPreset, router, onPresetSaved, scanning]);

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
            <div style={{
                display: 'inline-flex', alignItems: 'stretch',
                borderRadius: 'var(--radius-sm)', overflow: 'hidden',
                border: '1px solid var(--accent-primary)',
                minHeight: 34, flexShrink: 0,
            }}>
                <button
                    onClick={handleOneClick}
                    disabled={scanning}
                    aria-label={scanning ? 'Launching scan…' : undefined}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '7px 12px',
                        fontSize: 11, fontWeight: 600,
                        color: 'var(--text-inverse)',
                        backgroundColor: 'var(--accent-primary)',
                        border: 'none', cursor: scanning ? 'not-allowed' : 'pointer',
                        transition: 'opacity 0.15s',
                        whiteSpace: 'nowrap',
                        fontFamily: 'var(--font-sans)',
                        opacity: scanning ? 0.65 : 1,
                    }}
                    onMouseEnter={e => { if (!scanning) (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
                    onMouseLeave={e => { if (!scanning) (e.currentTarget as HTMLElement).style.opacity = '1'; }}>
                    {scanning
                        ? <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid currentColor', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite', display: 'inline-block', flexShrink: 0 }} />
                        : <Play size={11} />
                    }
                    {scanning ? 'Launching…' : (hasPreset ? presetLabel : 'Scan Now')}
                </button>

                <button
                    onClick={() => setShowModal(true)}
                    title="Change preset"
                    style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        padding: '7px 9px',
                        color: 'var(--text-inverse)',
                        backgroundColor: 'color-mix(in srgb, var(--accent-primary) 75%, black)',
                        borderLeft: '1px solid color-mix(in srgb, var(--accent-primary) 55%, black)',
                        border: 'none', cursor: 'pointer',
                        transition: 'opacity 0.15s',
                        fontFamily: 'var(--font-sans)',
                    }}
                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.75')}
                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}>
                    <ChevronDown size={11} />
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
