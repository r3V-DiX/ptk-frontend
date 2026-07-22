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
    finding:        Finding;
    onClose:        () => void;
    onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

// Inner panel reads from context — no local status state needed.
function InvestigationPanel({ finding, onClose }: { finding: Finding; onClose: () => void }) {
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
            />
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-primary)' }}>
                <FindingDrawerIntel finding={finding} />
                <FindingDrawerDetail finding={finding} />
            </div>
        </div>
    );
}

export default function FindingInvestigation({ finding, onClose, onStatusChange }: Props) {
    return (
        <InvestigationProvider onStatusChange={onStatusChange} initialFinding={finding}>
            <InvestigationPanel finding={finding} onClose={onClose} />
        </InvestigationProvider>
    );
}
