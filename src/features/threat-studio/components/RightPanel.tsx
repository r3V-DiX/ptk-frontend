'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  Play,
  X,
  Layers,
  ChevronRight,
  Filter,
} from 'lucide-react';
import {
  TS_BUTTONS,
  TS_SEVERITY_STYLES,
  TS_SURFACES,
  TS_THREAT_STATE_STYLES,
  TS_TYPOGRAPHY,
} from '../constants/theme';

interface RightPanelProps {
  threats: any[];
  selectedComponent: any | null;
  onClearSelectedComponent: () => void;
  onSelectThreatToVerify: (threat: any) => void;
  hasTarget: boolean;
}

export function RightPanel({
  threats,
  selectedComponent,
  onClearSelectedComponent,
  onSelectThreatToVerify,
  hasTarget,
}: RightPanelProps) {
  const [activeTab, setActiveTab] = useState<'register' | 'not_tested'>('register');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const notTestedThreats = threats.filter(
    (t: any) => !['tested_exploitable', 'tested_no_finding'].includes(t.current_state)
  );

  const baseList = activeTab === 'register' ? threats : notTestedThreats;

  // If a component is selected, filter threats to that component; otherwise apply category filter
  const displayedThreats = baseList.filter((t: any) => {
    if (selectedComponent) {
      return t.component_id === selectedComponent.id;
    }
    if (categoryFilter !== 'all') {
      return t.category.toLowerCase() === categoryFilter.toLowerCase();
    }
    return true;
  });

  const categories = ['all', 'Elevation', 'InfoDisclosure', 'Tampering', 'DoS', 'Spoofing', 'Repudiation'];

  return (
    <aside className={`${TS_SURFACES.card} flex flex-col h-full overflow-hidden`}>
      {/* Header / Selection banner */}
      {selectedComponent ? (
        <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--accent-subtle)]/20">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className={TS_TYPOGRAPHY.eyebrow}>Selected Element</span>
              <h3 className="text-[13px] font-bold text-[var(--text-primary)] truncate max-w-[240px]">
                {selectedComponent.name}
              </h3>
              <span className="text-[10px] font-mono text-[var(--accent-primary-text)]">
                {selectedComponent.component_type} · {selectedComponent.provenance}
              </span>
            </div>
            <button
              type="button"
              onClick={onClearSelectedComponent}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          {(selectedComponent.clustered_endpoint_keys || []).length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-1">
                Endpoints ({selectedComponent.clustered_endpoint_keys.length})
              </span>
              <div className="max-h-24 overflow-y-auto space-y-1 font-mono text-[11px] text-[var(--text-secondary)]">
                {selectedComponent.clustered_endpoint_keys.map((ep: string, idx: number) => (
                  <div key={idx} className="truncate bg-[var(--bg-elevated)] px-2 py-0.5 rounded">
                    {ep}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-3 border-b border-[var(--border-subtle)] space-y-2.5">
          <div className="flex gap-1 rounded-xl bg-[var(--bg-elevated)] p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'register'}
              onClick={() => setActiveTab('register')}
              className={`flex-1 rounded-[9px] py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'register'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              STRIDE Register ({threats.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'not_tested'}
              onClick={() => setActiveTab('not_tested')}
              className={`flex-1 rounded-[9px] py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'not_tested'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Not Tested ({notTestedThreats.length})
            </button>
          </div>

          {/* Quick filter pills */}
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat === 'all' ? 'All' : cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Threats list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {displayedThreats.length === 0 ? (
          <div className="py-12 text-center text-xs text-[var(--text-muted)]">
            {selectedComponent
              ? 'No STRIDE threats identified for this specific component.'
              : 'No threats match the selected filter.'}
          </div>
        ) : (
          displayedThreats.map((t) => {
            const stateInfo =
              TS_THREAT_STATE_STYLES[t.current_state] || TS_THREAT_STATE_STYLES.hypothesis;
            const isTestedNoFinding = t.current_state === 'tested_no_finding';
            const isExploitable = t.current_state === 'tested_exploitable';

            return (
              <div
                key={t.id}
                className={`${TS_SURFACES.elevated} p-3 space-y-2 transition-all duration-150 hover:border-[var(--border-strong)] border border-[var(--border-subtle)] rounded-xl`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                      {t.category}
                    </span>
                    {t.cwe_id && (
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {t.cwe_id}
                      </span>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stateInfo.className}`}
                  >
                    {stateInfo.label}
                  </span>
                </div>

                <div>
                  <h4 className="text-[13px] font-semibold text-[var(--text-primary)] leading-snug">
                    {t.title}
                  </h4>
                  <p className="mt-1 text-[12px] text-[var(--text-secondary)] leading-relaxed">
                    {t.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Risk: <span className={`${TS_TYPOGRAPHY.monoMetric} font-bold`}>{t.inherent_risk_score}</span>
                  </div>

                  {hasTarget && !isTestedNoFinding && !isExploitable && (
                    <button
                      type="button"
                      onClick={() => onSelectThreatToVerify(t)}
                      className={TS_BUTTONS.primary}
                      style={{ height: '28px', padding: '0 10px', fontSize: '11px' }}
                    >
                      <Play className="size-3" />
                      Verify with PTK
                    </button>
                  )}

                  {isTestedNoFinding && (
                    <span className="text-[10px] font-semibold text-[var(--status-success)] flex items-center gap-1">
                      Tested: No Finding
                    </span>
                  )}

                  {isExploitable && (
                    <span className="text-[10px] font-bold text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)] px-2 py-0.5 rounded">
                      Finding Confirmed
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
