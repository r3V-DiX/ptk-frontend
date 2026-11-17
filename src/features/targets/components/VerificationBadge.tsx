'use client';
// src/features/targets/components/VerificationBadge.tsx
// Verification status chip for target header / tables.

import React from 'react';
import { ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react';

interface VerificationBadgeProps {
    is_verified: boolean;
    verified_at: string | null;
    /** 'PENDING' when a challenge is active but not yet verified */
    pending?: boolean;
}

export function VerificationBadge({ is_verified, verified_at, pending }: VerificationBadgeProps) {
    if (is_verified) {
        return (
            <span
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 11,
                    fontWeight: 600,
                    backgroundColor: 'var(--status-success-bg, rgba(34,197,94,0.12))',
                    color: 'var(--status-success)',
                    border: '1px solid var(--status-success-border, rgba(34,197,94,0.25))',
                }}
                title={verified_at ? `Verified ${new Date(verified_at).toLocaleDateString()}` : 'Verified'}
            >
                <ShieldCheck size={12} />
                Verified
            </span>
        );
    }

    if (pending) {
        return (
            <span
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 11,
                    fontWeight: 600,
                    backgroundColor: 'var(--status-info-bg, rgba(99,102,241,0.12))',
                    color: 'var(--accent-primary)',
                    border: '1px solid var(--accent-primary-border, rgba(99,102,241,0.25))',
                }}
            >
                <ShieldAlert size={12} />
                Pending
            </span>
        );
    }

    return (
        <span
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)',
                fontSize: 11,
                fontWeight: 600,
                backgroundColor: 'var(--sev-medium-bg)',
                color: 'var(--sev-medium-text)',
                border: '1px solid var(--sev-medium-border)',
            }}
        >
            <ShieldX size={12} />
            Unverified
        </span>
    );
}
