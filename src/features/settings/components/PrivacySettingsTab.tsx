'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, Shield } from '@phosphor-icons/react';
import { Card } from './SettingsUiPrimitives';

export function PrivacySettingsTab() {
    return (
        <div className="space-y-5">
            <Card icon={<Lock size={16} />} title="Privacy & Data Rights" subtitle="Manage your personal data under DPDP Act 2023 and GDPR">
                <div className="space-y-4">
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 leading-relaxed">
                        Control how your personal data is processed, download a copy of your audit data, or request account deletion.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {[
                            { label: 'Manage Data Rights', href: '/dashboard/profile', desc: 'Download personal audit logs and consent records.' },
                            { label: 'Privacy Center', href: '/privacy-center', desc: 'Self-service data deletion and privacy statements.' },
                        ].map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-decoration-none transition-all shadow-2xs block group"
                            >
                                <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors mb-1">
                                    {item.label}
                                </div>
                                <div className="text-xs text-[var(--text-muted)] leading-normal">{item.desc}</div>
                            </Link>
                        ))}
                    </div>
                </div>
            </Card>

            <Card icon={<Shield size={16} />} title="Data Retention Policies" subtitle="Standard compliance retention timeframes">
                <div className="space-y-3.5">
                    {[
                        { label: 'Active Workspace Data', value: 'Retained continuously while account is active' },
                        { label: 'Deletion Request Window', value: '45 days after verified admin confirmation' },
                        { label: 'Inactivity Purge', value: '3 years of zero login activity' },
                        { label: 'Compliance Audit Records', value: 'Retained strictly as required by applicable laws' },
                    ].map(({ label, value }, i, arr) => (
                        <div
                            key={label}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between py-2.5 ${
                                i < arr.length - 1 ? 'border-b border-[var(--border-subtle)]' : ''
                            }`}
                        >
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-0.5 sm:mb-0">
                                {label}
                            </span>
                            <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">{value}</span>
                        </div>
                    ))}
                </div>
            </Card>
        </div>
    );
}
