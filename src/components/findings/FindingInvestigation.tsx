'use client';
// src/components/findings/FindingInvestigation.tsx
// Security Investigation Workspace — center panel for the 3-panel findings layout.
// Wraps DrawerHeader + DrawerIntel + DrawerDetail in InvestigationProvider.

import React, { useEffect } from 'react';
import type { Finding } from '@/lib/types/index';
import { InvestigationProvider, useInvestigation } from '@/contexts/investigation-context';
import FindingDrawerHeader from './FindingDrawerHeader';
import FindingDrawerIntel  from './FindingDrawerIntel';
import FindingDrawerDetail from './FindingDrawerDetail';

interface Props {
    finding:          Finding;
    onClose:          () => void;
    onStatusChange:   (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
    onFindingUpdate?: (updated: Finding) => void;
}

// Inner panel reads from context — no local status state needed.
function InvestigationPanel({
    finding, onClose, onFindingUpdate,
}: { finding: Finding; onClose: () => void; onFindingUpdate?: (updated: Finding) => void }) {
    const { currentStatus, updating, justUpdated, statusError, updateStatus, openFinding } = useInvestigation();

    // Sync context when user clicks a different finding row.
    useEffect(() => {
        openFinding(finding);
    }, [finding.id]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <div style={{
            display:       'flex',
            flexDirection: 'column',
            height:        '100%',
            background:    'var(--bg-primary)',
            overflow:      'hidden',
            fontFamily:    'var(--font-sans)',
        }}>
            <FindingDrawerHeader
                finding={finding}
                currentStatus={currentStatus}
                updating={updating}
                justUpdated={justUpdated}
                statusError={statusError}
                onClose={onClose}
                onStatusChange={updateStatus}
                onFindingUpdate={onFindingUpdate}
            />
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-primary)' }}>
                <FindingDrawerIntel finding={finding} />
                <FindingDrawerDetail finding={finding} />
            </div>
        </div>
    );
}

export default function FindingInvestigation({ finding, onClose, onStatusChange, onFindingUpdate }: Props) {
    return (
        <InvestigationProvider onStatusChange={onStatusChange} initialFinding={finding}>
            <InvestigationPanel finding={finding} onClose={onClose} onFindingUpdate={onFindingUpdate} />
        </InvestigationProvider>
    );
}
