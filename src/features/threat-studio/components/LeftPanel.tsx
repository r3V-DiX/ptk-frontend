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
  Boxes,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { canCreate } from '../utils/roleHelpers';

interface LeftPanelProps {
  modelId: string;
  components: any[];
  assumptions: any[];
  selectedComponentId?: string;
  onSelectComponent: (comp: any) => void;
  onRefresh: () => void;
  activeTab?: 'components' | 'assumptions';
  onTabChange?: (tab: 'components' | 'assumptions') => void;
  isDraft?: boolean;
  onQuickAddComponent?: (
    type: 'process' | 'datastore' | 'gateway' | 'external_entity'
  ) => void;
  isCreatingComponent?: boolean;
}

export function LeftPanel({
  modelId,
  components,
  assumptions,
  selectedComponentId,
  onSelectComponent,
  onRefresh,
  activeTab: controlledTab,
  onTabChange,
  isDraft = true,
  onQuickAddComponent,
  isCreatingComponent = false,
}: LeftPanelProps) {
  const [internalTab, setInternalTab] = useState<'components' | 'assumptions'>('components');
  const activeTab = controlledTab ?? internalTab;

  const handleTabChange = (tab: 'components' | 'assumptions') => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  const { orgRole, isPlatformAdmin } = useAuth();
  const allowEdit = canCreate(orgRole, isPlatformAdmin) && isDraft;

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const handleToggleLock = async (e: React.MouseEvent, comp: any) => {
    e.stopPropagation();
    if (!allowEdit) return;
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
    if (!allowEdit) return;
    setUpdatingId(assumptionId);
    setResolveError(null);
    try {
      await ptkClient.post(`/api/v2/threat-models/${modelId}/assumptions/${assumptionId}/resolve`, {
        status,
      });
      onRefresh();
    } catch (err) {
      setResolveError(err instanceof Error ? err.message : 'Failed to resolve assumption');
    } finally {
      setUpdatingId(null);
    }
  };

  const openAssumptions = assumptions.filter(
    (a) => !a?.status || a.status === 'open' || a.status === 'pending'
  );

  return (
    <aside className={`${TS_SURFACES.card} flex flex-col h-full overflow-hidden`}>
      <div className="p-3 border-b border-[var(--border-subtle)]">
        <div className="flex gap-1 rounded-xl bg-[var(--bg-elevated)] p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'components'}
            onClick={() => handleTabChange('components')}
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
            onClick={() => handleTabChange('assumptions')}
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
            {components.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-4 py-6 text-center space-y-4 rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)]/40 my-1 animate-in fade-in-0 duration-200">
                {/* Blueprint Icon Container */}
                <div className="relative flex size-12 items-center justify-center rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] shadow-xs">
                  <Boxes className="size-6 text-[var(--accent-primary)]" />
                  <span className="absolute -top-1 -right-1 flex size-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] opacity-75" />
                    <span className="relative inline-flex rounded-full size-2.5 bg-[var(--accent-primary)]" />
                  </span>
                </div>

                <div className="space-y-1 max-w-[240px]">
                  <h3 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                    No Components Mapped
                  </h3>
                  <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                    Place architecture nodes to map trust boundaries, data flows, and evaluate STRIDE threats.
                  </p>
                </div>

                {allowEdit ? (
                  <div className="w-full space-y-3 pt-1">
                    {/* Quick-add category grid */}
                    <div className="space-y-1.5 text-left">
                      <div className="flex items-center justify-between">
                        <span className={TS_TYPOGRAPHY.eyebrow}>Quick Add to Canvas</span>
                        {isCreatingComponent && (
                          <span className="flex items-center gap-1 text-[10px] text-[var(--accent-primary)] animate-pulse font-medium">
                            <Loader2 className="size-2.5 animate-spin" />
                            Placing...
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onQuickAddComponent?.('process')}
                          disabled={isCreatingComponent}
                          className="flex items-center gap-2 p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] hover:border-[var(--accent-primary)] text-left transition-all cursor-pointer group disabled:opacity-50"
                        >
                          <Server className="size-3.5 text-[var(--accent-primary-text)] group-hover:scale-110 transition-transform shrink-0" />
                          <div className="truncate">
                            <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                              Process
                            </div>
                            <div className="text-[9.5px] text-[var(--text-muted)] truncate">API / Service</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onQuickAddComponent?.('datastore')}
                          disabled={isCreatingComponent}
                          className="flex items-center gap-2 p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] hover:border-[var(--sev-medium)] text-left transition-all cursor-pointer group disabled:opacity-50"
                        >
                          <Database className="size-3.5 text-[var(--sev-medium-text)] group-hover:scale-110 transition-transform shrink-0" />
                          <div className="truncate">
                            <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                              Datastore
                            </div>
                            <div className="text-[9.5px] text-[var(--text-muted)] truncate">DB / Cache</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onQuickAddComponent?.('gateway')}
                          disabled={isCreatingComponent}
                          className="flex items-center gap-2 p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] hover:border-[var(--sev-high)] text-left transition-all cursor-pointer group disabled:opacity-50"
                        >
                          <ShieldCheck className="size-3.5 text-[var(--sev-high-text)] group-hover:scale-110 transition-transform shrink-0" />
                          <div className="truncate">
                            <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                              Gateway
                            </div>
                            <div className="text-[9.5px] text-[var(--text-muted)] truncate">Edge / WAF</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onQuickAddComponent?.('external_entity')}
                          disabled={isCreatingComponent}
                          className="flex items-center gap-2 p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] hover:border-[var(--sev-critical)] text-left transition-all cursor-pointer group disabled:opacity-50"
                        >
                          <Globe className="size-3.5 text-[var(--sev-critical-text)] group-hover:scale-110 transition-transform shrink-0" />
                          <div className="truncate">
                            <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                              External
                            </div>
                            <div className="text-[9.5px] text-[var(--text-muted)] truncate">Client / User</div>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Canvas Drag-and-drop hint */}
                    <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-2.5 text-left text-[11px] text-[var(--text-muted)] space-y-1">
                      <div className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                        <Sparkles className="size-3 text-[var(--accent-primary-text)]" />
                        <span>Canvas Drag & Drop</span>
                      </div>
                      <p className="leading-normal">
                        You can also drag node types directly from the floating canvas palette onto trust boundaries.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
                    <Lock className="size-3.5" />
                    <span>
                      {!isDraft
                        ? 'Published baseline snapshot is locked against changes.'
                        : 'Viewer role cannot place components.'}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              components.map((c) => {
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
            }))}
          </>
        )}

        {activeTab === 'assumptions' && (
          <>
            {resolveError && (
              <div
                role="alert"
                className="p-2.5 rounded-xl bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] text-[var(--sev-critical-text)] text-xs flex items-center justify-between"
              >
                <span>{resolveError}</span>
                <button
                  type="button"
                  onClick={() => setResolveError(null)}
                  className="p-1 hover:text-[var(--text-primary)]"
                >
                  <X className="size-3" />
                </button>
              </div>
            )}

            {assumptions.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                No assumptions recorded for this architecture.
              </div>
            ) : (
              assumptions.map((a) => {
                const isOpen = !a?.status || a.status === 'open' || a.status === 'pending';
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
                        {a.status || 'open'}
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
                          disabled={updatingId === a.id || !allowEdit}
                          title={
                            !allowEdit
                              ? !isDraft
                                ? 'Cannot resolve assumptions on a locked baseline snapshot'
                                : 'Viewer role cannot resolve assumptions'
                              : 'Confirm this architecture assumption'
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-[8px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] py-1 text-xs font-semibold text-[var(--status-success)] hover:bg-[var(--status-success)] hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Check className="size-3" /> Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveAssumption(a.id, 'rejected')}
                          disabled={updatingId === a.id || !allowEdit}
                          title={
                            !allowEdit
                              ? !isDraft
                                ? 'Cannot resolve assumptions on a locked baseline snapshot'
                                : 'Viewer role cannot resolve assumptions'
                              : 'Reject this architecture assumption'
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-[8px] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] py-1 text-xs font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical)] hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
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
