'use client';

import React from 'react';
import type { UserProfile } from '@/features/auth/services/auth.service';
import type { NotificationPrefs } from './SettingsUiPrimitives';
import { NotificationPreferencesPanel } from './NotificationPreferencesPanel';

export function NotificationsSettingsTab({
    prefs,
    onPreferencesChange,
}: {
    prefs?: NotificationPrefs | null;
    loading?: boolean;
    saving?: boolean;
    profile?: UserProfile | null;
    onToggle?: (key: keyof Omit<NotificationPrefs, 'min_severity' | 'recipient_emails'>, val: boolean) => void;
    onSeverity?: (val: NotificationPrefs['min_severity']) => void;
    onReset?: () => void;
    onPreferencesChange?: (prefs: NotificationPrefs) => void;
}) {
    return (
        <NotificationPreferencesPanel
            initialPrefs={prefs}
            onPreferencesChange={onPreferencesChange}
        />
    );
}

