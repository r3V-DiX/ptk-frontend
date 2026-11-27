'use client';

import React, { useState } from 'react';
import {
  Layers,
  HelpCircle,
  Lock,
  Unlock,
  Check,
  X,
  Server,
  Database,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { ptkClient } from '@/lib/api/client';

interface LeftPanelProps {
  modelId: string;
  components: any[];
  assumptions: any[];
  selectedComponentId?: string;
  onSelectComponent: (comp: any) => void;
  onRefresh: () => void;
}

export function LeftPanel({
  modelId,
  components,
  assumptions,
  selectedComponentId,
  onSelectComponent,
  onRefresh,
}: LeftPanelProps) {
  const [activeTab, setActiveTab] = useState<'components' | 'assumptions'>('components');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleToggleLock = async (e: React.MouseEvent, comp: any) => {
    e.stopPropagation();
    const isLocked = (comp.locked_fields || []).length > 0;
    const newLocks = isLocked ? [] : ['name', 'position', 'is_dormant'];
    setUpdatingId(comp.id);
    try {
      await ptkClient.put(`/api/v2/threat-models/${modelId}/canvas`, {
        nodes: [{ id: comp.id, locked_fields: newLocks }],
      });
      onRefresh();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleResolveAssumption = async (assumptionId: string, status: 'confirmed' | 'rejected') => {
    setUpdatingId(assumptionId);
    try {
      await ptkClient.post(`/api/v2/threat-models/${modelId}/assumptions/${assumptionId}/resolve`, {
        status,
      });
      onRefresh();
    } finally {
      setUpdatingId(null);
    }
  };

  const openAssumptions = assumptions.filter((a) => a.status === 'open');

  return (
    <aside className={`${TS_SURFACES.card} flex flex-col h-full overflow-hidden`}>
      <div className="p-3 border-b border-[var(--border-subtle)]">
        <div className="flex gap-1 rounded-xl bg-[var(--bg-elevated)] p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'components'}
            onClick={() => setActiveTab('components')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-[9px] py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'components'
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Layers className="size-3.5" />
            Components ({components.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'assumptions'}
            onClick={() => setActiveTab('assumptions')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-[9px] py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'assumptions'
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <HelpCircle className="size-3.5" />
            Assumptions ({openAssumptions.length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {activeTab === 'components' && (
          <>
            {components.map((c) => {
              const isSelected = c.id === selectedComponentId;
              const isLocked = (c.locked_fields || []).length > 0;
              const routes = c.clustered_endpoint_keys || [];
              const Icon =
                c.component_type === 'datastore'
                  ? Database
                  : c.component_type === 'gateway'
                    ? ShieldCheck
                    : c.component_type === 'external_entity'
                      ? Globe
                      : Server;

              return (
                <div
                  key={c.id}
                  onClick={() => onSelectComponent(c)}
                  className={`${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/30 ring-1 ring-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                  } border rounded-xl p-2.5 cursor-pointer transition-all duration-150`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="size-4 text-[var(--accent-primary-text)] shrink-0 mt-0.5" />
                      <div className="truncate">
                        <span className="text-[13px] font-semibold text-[var(--text-primary)] block truncate">
                          {c.name}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-mono">
                          {c.component_type}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      title={isLocked ? 'Locked against scan overwrites. Click to unlock.' : 'Click to lock against scan drift.'}
                      onClick={(e) => handleToggleLock(e, c)}
                      disabled={updatingId === c.id}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
                    >
                      {isLocked ? <Lock className="size-3.5 text-[var(--accent-primary)]" /> : <Unlock className="size-3.5" />}
                    </button>
                  </div>

                  <div className="mt-2 pt-1.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className={TS_TYPOGRAPHY.eyebrow}>Score: {c.sensitivity_score}/5</span>
                    {routes.length > 0 && (
                      <span className={`${TS_TYPOGRAPHY.monoMetric} text-[11px]`}>
                        {routes.length} routes
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {activeTab === 'assumptions' && (
          <>
            {assumptions.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                No open assumptions recorded.
              </div>
            ) : (
              assumptions.map((a) => {
                const isOpen = a.status === 'open';
                return (
                  <div
                    key={a.id}
                    className={`${TS_SURFACES.elevated} p-3 space-y-2 text-xs`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={TS_TYPOGRAPHY.eyebrow}>Assumption</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          a.status === 'confirmed'
                            ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
                            : a.status === 'rejected'
                              ? 'bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)]'
                              : 'bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)]'
                        }`}
                      >
                        {a.status}
                      </span>
                    </div>

                    <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                      {a.statement}
                    </p>

                    {isOpen && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleResolveAssumption(a.id, 'confirmed')}
                          disabled={updatingId === a.id}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-[8px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] py-1 text-xs font-semibold text-[var(--status-success)] hover:bg-[var(--status-success)] hover:text-white transition-colors cursor-pointer"
                        >
                          <Check className="size-3" /> Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveAssumption(a.id, 'rejected')}
                          disabled={updatingId === a.id}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-[8px] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] py-1 text-xs font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical)] hover:text-white transition-colors cursor-pointer"
                        >
                          <X className="size-3" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}
      </div>
    </aside>
  );
}
