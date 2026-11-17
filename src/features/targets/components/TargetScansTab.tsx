'use client';
// src/features/targets/components/TargetScansTab.tsx
// Scans tab: the existing "Scans & Timeline" content plus a Schedules view for
// this target. The scans panel stays mounted (hidden) so timeline filters survive a
// view switch; the schedules list only mounts while it is visible, so its polling
// and realtime subscription are not running in the background.

import React from 'react';
import ScheduledScansList from '@/components/scheduled-scans/ScheduledScansList';
import { ScansTimelineTab } from './ScansTimelineTab';
import { SubViewTabs, type SubViewOption } from './SubViewTabs';
import type { ScansView } from './target-tabs';
import type { ScansTabProps } from './ScansTab';

const VIEWS: readonly SubViewOption<ScansView>[] = [
    { key: 'scans',     label: 'Scans' },
    { key: 'schedules', label: 'Schedules' },
];

export interface TargetScansTabProps extends ScansTabProps {
    targetId: string;
    targetHost: string;
    isGroup: boolean;
    view: ScansView;
    onViewChange: (view: ScansView) => void;
}

export function TargetScansTab({ targetId, targetHost, isGroup, view, onViewChange, ...scansProps }: TargetScansTabProps) {
    return (
        <div className="flex flex-col gap-4">
            <SubViewTabs options={VIEWS} active={view} onChange={onViewChange} ariaLabel="Scans views" idPrefix="target-scans" />

            <div id="target-scans-panel" role="tabpanel" aria-labelledby={`target-scans-tab-${view}`}>
                <div hidden={view !== 'scans'}>
                    <ScansTimelineTab targetId={targetId} {...scansProps} />
                </div>
                {view === 'schedules' && (
                    <ScheduledScansList target={{ id: targetId, host: targetHost, isGroup }} />
                )}
            </div>
        </div>
    );
}
