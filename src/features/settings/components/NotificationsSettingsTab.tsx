'use client';

import React from 'react';
import { Bell, Shield } from '@phosphor-icons/react';
import type { UserProfile } from '@/features/auth/services/auth.service';
import { Card, Row, Toggle, Btn, Skel, SeverityPicker, type NotificationPrefs } from './SettingsUiPrimitives';

export function NotificationsSettingsTab({
    prefs,
    loading,
    saving,
    onToggle,
    onSeverity,
    onReset,
}: {
    prefs: NotificationPrefs | null;
    loading: boolean;
    saving: boolean;
    profile: UserProfile | null;
    onToggle: (key: keyof Omit<NotificationPrefs, 'min_severity'>, val: boolean) => void;
    onSeverity: (val: NotificationPrefs['min_severity']) => void;
    onReset: () => void;
}) {
    const skelRows = (count: number) => (
        <div className="space-y-4 py-2">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="flex justify-between items-center py-2">
                    <div className="space-y-1.5 flex-1 pr-4">
                        <Skel w="180px" h="14px" />
                        <Skel w="260px" h="11px" />
                    </div>
                    <Skel w="40px" h="22px" />
                </div>
            ))}
        </div>
    );

    return (
        <div className="space-y-5">
            <Card icon={<Bell size={16} />} title="Manual Scans" subtitle="Scans and audits you trigger directly from the dashboard">
                {loading ? (
                    skelRows(2)
                ) : (
                    <>
                        <Row
                            label="Scan complete notification"
                            sub="Receive email and in-app alerts when a manually triggered vulnerability scan finishes."
                            control={<Toggle checked={prefs?.manual_complete ?? true} onChange={(v) => onToggle('manual_complete', v)} disabled={saving} />}
                        />
                        <Row
                            label="Scan failed notification"
                            sub="Receive email and in-app alerts when a manually triggered scan encounters errors or fails."
                            control={<Toggle checked={prefs?.manual_failed ?? true} onChange={(v) => onToggle('manual_failed', v)} disabled={saving} />}
                            last
                        />
                    </>
                )}
            </Card>

            <Card icon={<Bell size={16} />} title="Scheduled Scans" subtitle="Automated perimeter audits running on custom cron schedules">
                {loading ? (
                    skelRows(2)
                ) : (
                    <>
                        <Row
                            label="Scheduled scan complete"
                            sub="Receive email and in-app summaries whenever a background cron scan finishes running."
                            control={<Toggle checked={prefs?.scheduled_complete ?? true} onChange={(v) => onToggle('scheduled_complete', v)} disabled={saving} />}
                        />
                        <Row
                            label="Scheduled scan failed"
                            sub="Receive email and in-app alerts if an automated recurring scan encounters execution errors."
                            control={<Toggle checked={prefs?.scheduled_failed ?? true} onChange={(v) => onToggle('scheduled_failed', v)} disabled={saving} />}
                            last
                        />
                    </>
                )}
            </Card>

            <Card icon={<Shield size={16} />} title="Finding Severity Filter" subtitle="Filter scan alerts so you are only notified for findings meeting your minimum severity">
                <div className="py-1">
                    {loading ? <Skel w="160px" h="30px" /> : <SeverityPicker value={prefs?.min_severity ?? null} onChange={onSeverity} />}
                </div>
            </Card>

            {!loading && (
                <div className="flex justify-end pt-1">
                    <Btn onClick={onReset} disabled={saving} variant="ghost" size="sm">
                        Reset All to Defaults
                    </Btn>
                </div>
            )}
        </div>
    );
}
