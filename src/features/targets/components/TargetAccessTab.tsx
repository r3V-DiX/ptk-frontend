'use client';
// src/features/targets/components/TargetAccessTab.tsx
// Access tab: Ownership and Auth & Roles in one place.

import React from 'react';
import { OwnershipVerificationPanel } from './OwnershipVerificationPanel';
import { TargetCredentialsTab } from './TargetCredentialsTab';
import { SubViewTabs, type SubViewOption } from './SubViewTabs';
import type { AccessView } from './target-tabs';

const VIEWS: readonly SubViewOption<AccessView>[] = [
    { key: 'ownership',  label: 'Ownership' },
    { key: 'auth-roles', label: 'Auth & Roles' },
];

export interface TargetAccessTabProps {
    targetId: string;
    targetHost: string;
    view: AccessView;
    onViewChange: (view: AccessView) => void;
    onVerified: () => void;
    onRevoked?: () => void;
    onCredentialsCountChange: (count: number) => void;
}

export function TargetAccessTab({
    targetId, targetHost, view, onViewChange, onVerified, onRevoked, onCredentialsCountChange,
}: TargetAccessTabProps) {
    return (
        <div className="flex flex-col gap-4">
            <SubViewTabs options={VIEWS} active={view} onChange={onViewChange} ariaLabel="Access views" idPrefix="target-access" />

            <div id="target-access-panel" role="tabpanel" aria-labelledby={`target-access-tab-${view}`}>
                {view === 'ownership' ? (
                    <OwnershipVerificationPanel targetId={targetId} targetHost={targetHost} onVerified={onVerified} onRevoked={onRevoked} />
                ) : (
                    <TargetCredentialsTab targetId={targetId} targetHost={targetHost} onCountChange={onCredentialsCountChange} />
                )}
            </div>
        </div>
    );
}
