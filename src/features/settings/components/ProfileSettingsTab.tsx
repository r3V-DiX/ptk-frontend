'use client';

import React, { useState, useEffect } from 'react';
import { User, PencilSimple as Pencil, CheckCircle } from '@phosphor-icons/react';
import { useAuth } from '@/contexts/auth-context';
import { authService, type UserProfile } from '@/features/auth/services/auth.service';
import { Card, Btn, Input } from './SettingsUiPrimitives';

export function ProfileSettingsTab({
    profile,
    onToast,
}: {
    profile: UserProfile | null;
    onToast: (msg: string, type: 'success' | 'error') => void;
}) {
    const { refreshUser } = useAuth();
    const [editing, setEditing] = useState(false);
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (profile) {
            setFirstName(profile.firstName || '');
            setLastName(profile.lastName || '');
        }
    }, [profile]);

    const saveProfile = async () => {
        if (!firstName.trim()) return;
        setSaving(true);
        try {
            await authService.updateProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
            await refreshUser();
            onToast('Profile updated', 'success');
            setEditing(false);
        } catch {
            onToast('Failed to update profile', 'error');
        } finally {
            setSaving(false);
        }
    };

    if (!profile) return null;

    return (
        <Card
            icon={<User size={16} />}
            title="Profile Information"
            subtitle="Your personal account credentials and display name"
            action={
                !editing ? (
                    <Btn onClick={() => setEditing(true)} variant="default" size="sm">
                        <Pencil size={13} /> <span>Edit Profile</span>
                    </Btn>
                ) : undefined
            }
        >
            <div>
                {editing && (
                    <div className="pb-5 mb-5 border-b border-[var(--border-subtle)] space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <Input value={firstName} onChange={setFirstName} placeholder="First name" disabled={saving} />
                            <Input value={lastName} onChange={setLastName} placeholder="Last name" disabled={saving} />
                        </div>
                        <div className="flex gap-2.5">
                            <Btn onClick={saveProfile} variant="accent" size="sm" disabled={saving || !firstName.trim()}>
                                {saving ? 'Saving...' : 'Save Changes'}
                            </Btn>
                            <Btn
                                onClick={() => {
                                    setFirstName(profile.firstName || '');
                                    setLastName(profile.lastName || '');
                                    setEditing(false);
                                }}
                                variant="ghost"
                                size="sm"
                                disabled={saving}
                            >
                                Cancel
                            </Btn>
                        </div>
                    </div>
                )}
                <div className="space-y-4">
                    {[
                        { label: 'Email Address', value: profile.email, mono: true },
                        { label: 'Full Name', value: `${profile.firstName} ${profile.lastName}`.trim() || '—', mono: false },
                        { label: 'Account Role', value: profile.role, mono: false },
                        { label: 'Verification', value: profile.isEmailVerified ? 'Verified Account' : 'Unverified', warn: !profile.isEmailVerified },
                    ].map(({ label, value, warn, mono }, i, arr) => (
                        <div
                            key={label}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between py-3 ${
                                i < arr.length - 1 ? 'border-b border-[var(--border-subtle)]' : ''
                            }`}
                        >
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 sm:mb-0">
                                {label}
                            </span>
                            <span
                                className={`text-xs sm:text-sm font-medium ${mono ? 'font-mono' : ''} ${
                                    warn ? 'text-[var(--status-warning)]' : 'text-[var(--text-primary)]'
                                } flex items-center gap-1.5`}
                            >
                                {value}
                                {label === 'Verification' && profile.isEmailVerified && (
                                    <CheckCircle size={14} weight="fill" className="text-[var(--status-success)]" />
                                )}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
}
