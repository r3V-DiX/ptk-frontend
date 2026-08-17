'use client';
// src/components/findings/FindingInvestigation.tsx
// Security Investigation Workspace — center panel for the findings layout.
// Wraps DrawerHeader + DrawerIntel + DrawerDetail in InvestigationProvider with tabbed SOC navigation.

import React, { useState, useEffect } from 'react';
import type { Finding } from '@/lib/types/index';
import { InvestigationProvider, useInvestigation } from '@/contexts/investigation-context';
import FindingDrawerHeader, { InvestigationTab } from './FindingDrawerHeader';
import FindingDrawerIntel from './FindingDrawerIntel';
import FindingDrawerDetail from './FindingDrawerDetail';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';

interface Props {
  finding: Finding;
  onClose: () => void;
  onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
  onFindingUpdate?: (updated: Finding) => void;
}

// Inner panel reads from context — no local status state needed.
function InvestigationPanel({
  finding,
  onClose,
  onFindingUpdate,
}: {
  finding: Finding;
  onClose: () => void;
  onFindingUpdate?: (updated: Finding) => void;
}) {
  const { currentStatus, updating, justUpdated, statusError, updateStatus, openFinding } = useInvestigation();
  const [activeTab, setActiveTab] = useState<InvestigationTab>('ai');

  // Sync context when user clicks a different finding row.
  useEffect(() => {
    openFinding(finding);
  }, [finding.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const raw = finding.ai_remediation as Record<string, unknown> | null;
  const initialRemediation = raw && !raw.__error__ ? (raw as any) : null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--bg-base)',
        overflow: 'hidden',
        fontFamily: 'var(--font-sans)',
      }}
    >
      <FindingDrawerHeader
        finding={finding}
        currentStatus={currentStatus}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        updating={updating}
        justUpdated={justUpdated}
        statusError={statusError}
        onClose={onClose}
        onStatusChange={updateStatus}
        onFindingUpdate={onFindingUpdate}
      />

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          background: 'var(--bg-base)',
          padding: '12px 14px',
        }}
      >
        {activeTab === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--accent-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '18px 20px',
                boxShadow: '0 0 0 1px var(--accent-subtle)',
              }}
            >
              <AIAnalysisPanel findingId={finding.id} initialData={initialRemediation} />
            </div>
            <FindingDrawerDetail finding={finding} mode="remediation" />
          </div>
        )}

        {activeTab === 'intel' && <FindingDrawerIntel finding={finding} />}

        {activeTab === 'evidence' && <FindingDrawerDetail finding={finding} mode="evidence" />}

        {activeTab === 'comments' && <FindingDrawerDetail finding={finding} mode="comments" />}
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
