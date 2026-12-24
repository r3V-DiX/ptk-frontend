'use client';
// src/features/targets/components/TargetAccessTab.tsx
// Access tab: Auth & Roles credentials for the target.

import React from 'react';
import { TargetCredentialsTab } from './TargetCredentialsTab';

export interface TargetAccessTabProps {
    targetId: string;
    targetHost: string;
    onCredentialsCountChange: (count: number) => void;
}

export function TargetAccessTab({
    targetId, targetHost, onCredentialsCountChange,
}: TargetAccessTabProps) {
    return (
        <div className="flex flex-col gap-4">
            <TargetCredentialsTab
                targetId={targetId}
                targetHost={targetHost}
                onCountChange={onCredentialsCountChange}
            />
        </div>
    );
}
