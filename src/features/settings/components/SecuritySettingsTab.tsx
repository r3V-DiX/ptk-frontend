'use client';

import React, { useState, useEffect } from 'react';
import { Shield, SignOut as LogOut, Desktop as Monitor } from '@phosphor-icons/react';
import { useAuth } from '@/contexts/auth-context';
import { authService, type SessionInfo } from '@/features/auth/services/auth.service';
import { timeAgo } from '@/lib/utils/time';
import { Card, Btn, Skel } from './SettingsUiPrimitives';

export function SecuritySettingsTab({ onToast }: { onToast: (msg: string, type: 'success' | 'error') => void }) {
    const { logoutFromAllDevices } = useAuth();
    const [sessions, setSessions] = useState<SessionInfo[]>([]);
    const [sessLoad, setSessLoad] = useState(true);
    const [sessError, setSessError] = useState<string | null>(null);
    const [loggingOut, setLoggingOut] = useState(false);

    useEffect(() => {
        authService.getSessions()
            .then(data => setSessions(data))
            .catch(() => setSessError('Could not load active sessions.'))
            .finally(() => setSessLoad(false));
    }, []);

    const logoutAll = async () => {
        setLoggingOut(true);
        try {
            await logoutFromAllDevices();
            setSessions([]);
            onToast('All sessions terminated', 'success');
        } catch {
            onToast('Failed to logout all sessions', 'error');
        } finally {
            setLoggingOut(false);
        }
    };

    return (
        <Card
            icon={<Shield size={16} />}
            title="Active Login Sessions"
            subtitle="Devices and browsers currently authenticated to your account"
            action={
                sessions.length > 0 ? (
                    <Btn onClick={logoutAll} variant="danger" size="sm" disabled={loggingOut}>
                        <LogOut size={13} />
                        <span>{loggingOut ? 'Logging out...' : 'Terminate All Sessions'}</span>
                    </Btn>
                ) : undefined
            }
        >
            <div>
                {sessLoad ? (
                    <div className="space-y-3 py-2">
                        {[1, 2].map((i) => (
                            <div key={i} className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-2">
                                <Skel w="160px" h="12px" />
                                <Skel w="120px" h="10px" />
                            </div>
                        ))}
                    </div>
                ) : sessError ? (
                    <p className="text-xs text-[var(--sev-critical-text)] font-semibold my-2">{sessError}</p>
                ) : sessions.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] my-2">No active sessions found.</p>
                ) : (
                    <div className="space-y-3">
                        {sessions.map((s, i) => (
                            <div
                                key={s.id}
                                className={`p-4 rounded-xl border ${
                                    i === 0
                                        ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)]'
                                        : 'border-[var(--border-default)] bg-[var(--bg-elevated)]'
                                } flex items-center justify-between gap-4`}
                            >
                                <div className="space-y-1">
                                    <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                                        <Monitor size={15} />
                                        <span>{i === 0 ? 'Current Active Session' : s.summary}</span>
                                    </div>
                                    <div className="text-[11px] text-[var(--text-muted)] font-mono">
                                        {s.ipAddress || 'Unknown IP'} • Last active {timeAgo(s.lastActivity)}
                                    </div>
                                </div>
                                {i === 0 && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-primary)] text-white text-[10px] font-bold font-mono">
                                        THIS DEVICE
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Card>
    );
}
