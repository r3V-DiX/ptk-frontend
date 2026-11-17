'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import {
  Bell,
  User,
  Shield,
  Lock,
  Lightning,
  GearSix as SettingsIcon,
} from '@phosphor-icons/react';
import { API } from '@/config/api.config';
import {
  type Section,
  type NotificationPrefs,
  type PrefsResponse,
} from './SettingsUiPrimitives';
import { ProfileSettingsTab } from './ProfileSettingsTab';
import { SecuritySettingsTab } from './SecuritySettingsTab';
import { NotificationsSettingsTab } from './NotificationsSettingsTab';
import { PrivacySettingsTab } from './PrivacySettingsTab';
import { PlanAndQuotasTab } from './PlanAndQuotasTab';

export default function SettingsPage() {
    const { user: authUser } = useAuth();
    const { success, error: toastError } = useToast();
    const [section, setSection] = useState<Section>('notifications');
    const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        ptkClient.get<PrefsResponse>(API.PREFERENCES_V2.GET)
            .then(r => setPrefs(r.data.notifications))
            .catch(() => toastError('Failed to load preferences'))
            .finally(() => setLoading(false));
    }, [toastError]);

    const savePrefs = useCallback(async (updated: NotificationPrefs) => {
        setSaving(true);
        setPrefs(updated);
        try {
            await ptkClient.patch(API.PREFERENCES_V2.UPDATE, { notifications: updated });
            success('Saved');
        } catch {
            toastError('Failed to save');
        } finally {
            setSaving(false);
        }
    }, [success, toastError]);

    const togglePref = (key: keyof Omit<NotificationPrefs, 'min_severity'>, val: boolean) => {
        if (!prefs) return;
        savePrefs({ ...prefs, [key]: val });
    };

    const setSeverity = (val: NotificationPrefs['min_severity']) => {
        if (!prefs) return;
        savePrefs({ ...prefs, min_severity: val });
    };

    const resetPrefs = async () => {
        setSaving(true);
        try {
            await ptkClient.delete(API.PREFERENCES_V2.RESET);
            const res = await ptkClient.get<PrefsResponse>(API.PREFERENCES_V2.GET);
            setPrefs(res.data.notifications);
            success('Reset to defaults');
        } catch {
            toastError('Reset failed');
        } finally {
            setSaving(false);
        }
    };

    const navItems: { key: Section; label: string; icon: React.ReactNode }[] = [
        { key: 'notifications', label: 'Notifications', icon: <Bell size={16} /> },
        { key: 'plan', label: 'Plan & Quotas', icon: <Lightning size={16} /> },
        { key: 'profile', label: 'Profile', icon: <User size={16} /> },
        { key: 'security', label: 'Security', icon: <Shield size={16} /> },
        { key: 'privacy', label: 'Privacy & DPDP', icon: <Lock size={16} /> },
    ];

    return (
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24 animate-fadeUp">
            {/* Top Enterprise Header Card */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                        <div className="size-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 shadow-xs">
                            <SettingsIcon size={24} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                                    Account &amp; Workspace Settings
                                </h1>
                                {saving && (
                                    <span className="px-3 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] font-mono text-xs font-bold text-[var(--accent-primary-text)] shadow-2xs animate-pulse">
                                        Saving Changes...
                                    </span>
                                )}
                            </div>
                            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
                                Manage personal notification preferences, active device sessions, security tokens, and privacy controls.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Settings Layout */}
            <div className="flex flex-col md:grid md:grid-cols-[240px_1fr] gap-5 md:gap-6 items-start">
                {/* Navigation Menu — Horizontal scrollable pill bar on mobile, vertical sidebar on desktop */}
                <div className="w-full flex flex-row md:flex-col gap-1.5 p-1.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-x-auto no-scrollbar md:sticky md:top-6 flex-shrink-0">
                    {navItems.map((item) => {
                        const active = section === item.key;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => setSection(item.key)}
                                className={`flex items-center gap-2 md:gap-3 px-3 py-2.5 md:py-3 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer text-left flex-shrink-0 md:w-full ${
                                    active
                                        ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20'
                                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                                }`}
                            >
                                <span className={active ? 'text-white' : 'text-[var(--text-muted)]'}>{item.icon}</span>
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Content Area */}
                <div className="w-full min-w-0">
                    {section === 'notifications' && (
                        <NotificationsSettingsTab
                            prefs={prefs}
                            loading={loading}
                            saving={saving}
                            profile={authUser}
                            onToggle={togglePref}
                            onSeverity={setSeverity}
                            onReset={resetPrefs}
                            onPreferencesChange={setPrefs}
                        />
                    )}
                    {section === 'plan' && <PlanAndQuotasTab />}
                    {section === 'profile' && (
                        <ProfileSettingsTab
                            profile={authUser}
                            onToast={(msg, type) => (type === 'success' ? success(msg) : toastError(msg))}
                        />
                    )}
                    {section === 'security' && (
                        <SecuritySettingsTab
                            onToast={(msg, type) => (type === 'success' ? success(msg) : toastError(msg))}
                        />
                    )}
                    {section === 'privacy' && <PrivacySettingsTab />}
                </div>
            </div>
        </div>
    );
}
