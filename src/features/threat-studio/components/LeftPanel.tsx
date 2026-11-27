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
  RotateCcw,
  Search,
  CheckCircle2,
  FileText,
  MessageSquarePlus,
  UserCheck,
  Pencil,
} from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { canCreate } from '../utils/roleHelpers';
import { timeAgo, formatDateTime } from '@/lib/utils/time';

function formatAuditor(
  confirmedBy?: string | null,
  currentUserEmail?: string,
  currentUserId?: string
) {
  if (!confirmedBy) return 'Analyst';
  if (
    (currentUserEmail && confirmedBy.toLowerCase() === currentUserEmail.toLowerCase()) ||
    (currentUserId && confirmedBy === currentUserId)
  ) {
    return 'you';
  }
  if (confirmedBy.includes('@')) {
    return confirmedBy;
  }
  if (confirmedBy.length > 20) {
    return `Analyst (${confirmedBy.slice(0, 8)})`;
  }
  return confirmedBy;
}

interface LeftPanelProps {
  modelId: string;
  components: any[];
  boundaries?: any[];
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
  boundaries = [],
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

  const { orgRole, isPlatformAdmin, user } = useAuth();
  const allowEdit = canCreate(orgRole, isPlatformAdmin) && isDraft;

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [assumptionFilter, setAssumptionFilter] = useState<'all' | 'open' | 'confirmed' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBySelectedNode, setFilterBySelectedNode] = useState(false);
  const [expandedRationaleId, setExpandedRationaleId] = useState<string | null>(null);
  const [rationaleDrafts, setRationaleDrafts] = useState<Record<string, string>>({});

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

  const handleResolveAssumption = async (
    assumptionId: string,
    status: 'confirmed' | 'rejected' | 'open',
    rationale?: string
  ) => {
    if (!allowEdit) return;
    setUpdatingId(assumptionId);
    setResolveError(null);
    try {
      await ptkClient.post(`/api/v2/threat-models/${modelId}/assumptions/${assumptionId}/resolve`, {
        status,
        ...(rationale !== undefined ? { rationale: rationale.trim() || null } : {}),
      });
      setExpandedRationaleId(null);
      setRationaleDrafts((prev) => {
        const next = { ...prev };
        delete next[assumptionId];
        return next;
      });
      onRefresh();
    } catch (err: any) {
      setResolveError(
        err?.response?.data?.detail || err?.message || 'Failed to update assumption status. Please try again.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const openAssumptions = assumptions.filter(
    (a) => !a?.status || a.status === 'open' || a.status === 'pending'
  );
  const confirmedAssumptions = assumptions.filter((a) => a?.status === 'confirmed');
  const rejectedAssumptions = assumptions.filter((a) => a?.status === 'rejected');
  const resolvedAssumptions = assumptions.filter(
    (a) => a?.status === 'confirmed' || a?.status === 'rejected'
  );
  const totalAssumptions = assumptions.length;
  const progressPercent = totalAssumptions > 0 ? Math.round((resolvedAssumptions.length / totalAssumptions) * 100) : 0;

  const selectedNode = selectedComponentId
    ? components.find((c) => c.id === selectedComponentId) ||
      (boundaries || []).find((b) => b.id === selectedComponentId)
    : null;

  const filteredAssumptions = assumptions.filter((a) => {
    const isOpen = !a?.status || a.status === 'open' || a.status === 'pending';
    if (assumptionFilter === 'open' && !isOpen) return false;
    if (assumptionFilter === 'confirmed' && a?.status !== 'confirmed') return false;
    if (assumptionFilter === 'rejected' && a?.status !== 'rejected') return false;

    if (filterBySelectedNode && selectedComponentId) {
      if (a.linked_element_id !== selectedComponentId) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const statementMatch = (a.statement || '').toLowerCase().includes(q);
      const rationaleMatch = (a.rationale || '').toLowerCase().includes(q);
      const auditorMatch = (a.confirmed_by || '').toLowerCase().includes(q);
      const linked = a.linked_element_id
        ? components.find((c) => c.id === a.linked_element_id) ||
          (boundaries || []).find((b) => b.id === a.linked_element_id)
        : null;
      const linkedMatch = linked?.name ? linked.name.toLowerCase().includes(q) : false;
      if (!statementMatch && !linkedMatch && !rationaleMatch && !auditorMatch) return false;
    }

    return true;
  });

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
              <>
                {/* 1. Resolution Progress Meter */}
                <div className="space-y-1 mb-2 px-0.5">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="text-[var(--text-muted)] font-medium">Triage Progress</span>
                    <span className="font-mono text-[var(--text-secondary)] font-semibold">
                      {resolvedAssumptions.length}/{totalAssumptions} ({progressPercent}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        progressPercent === 100 ? 'bg-[var(--status-success)]' : 'bg-[var(--accent-primary)]'
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* 2. Instant Search Filter Bar */}
                <div className="relative mb-2">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-[var(--text-muted)] pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by statement or component..."
                    className="w-full pl-7 pr-7 py-1 text-[11px] bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>

                {/* 3. Contextual Selected Node Filter */}
                {selectedNode && (
                  <div className="flex items-center justify-between mb-2 px-2 py-1 bg-[var(--accent-subtle)]/30 border border-[var(--accent-border)] rounded-lg text-[11px]">
                    <span className="truncate text-[var(--accent-primary-text)] font-medium text-[10.5px]">
                      Node: {selectedNode.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFilterBySelectedNode((prev) => !prev)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                        filterBySelectedNode
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      {filterBySelectedNode ? 'Filtered ✓' : 'Filter to node'}
                    </button>
                  </div>
                )}

                {/* 4. Segmented Triage Pills */}
                <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--bg-elevated)] p-0.5 text-[10.5px] mb-2" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={assumptionFilter === 'all'}
                    onClick={() => setAssumptionFilter('all')}
                    className={`py-1 rounded-[6px] font-medium transition-all cursor-pointer text-center truncate ${
                      assumptionFilter === 'all'
                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    All ({assumptions.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={assumptionFilter === 'open'}
                    onClick={() => setAssumptionFilter('open')}
                    className={`py-1 rounded-[6px] font-medium transition-all cursor-pointer text-center truncate ${
                      assumptionFilter === 'open'
                        ? 'bg-[var(--bg-card)] text-[var(--accent-primary-text)] shadow-xs font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Open ({openAssumptions.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={assumptionFilter === 'confirmed'}
                    onClick={() => setAssumptionFilter('confirmed')}
                    className={`py-1 rounded-[6px] font-medium transition-all cursor-pointer text-center truncate ${
                      assumptionFilter === 'confirmed'
                        ? 'bg-[var(--bg-card)] text-[var(--status-success)] shadow-xs font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Conf ({confirmedAssumptions.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={assumptionFilter === 'rejected'}
                    onClick={() => setAssumptionFilter('rejected')}
                    className={`py-1 rounded-[6px] font-medium transition-all cursor-pointer text-center truncate ${
                      assumptionFilter === 'rejected'
                        ? 'bg-[var(--bg-card)] text-[var(--sev-critical-text)] shadow-xs font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Rej ({rejectedAssumptions.length})
                  </button>
                </div>

                {/* 5. Triage Results List or Empty State */}
                {filteredAssumptions.length === 0 ? (
                  assumptionFilter === 'open' && openAssumptions.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[var(--text-muted)] space-y-2 rounded-xl border border-dashed border-[var(--border-subtle)] p-4 my-2">
                      <div className="flex size-9 mx-auto items-center justify-center rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)]">
                        <CheckCircle2 className="size-5" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[var(--text-primary)] text-[12.5px]">All Assumptions Triaged</p>
                        <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                          No pending hypotheses remain. All architecture controls have been confirmed or rejected.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAssumptionFilter('all')}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary-text)] hover:underline font-medium cursor-pointer pt-1"
                      >
                        View all ({assumptions.length})
                      </button>
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-[var(--text-muted)] space-y-2 rounded-xl border border-dashed border-[var(--border-subtle)] p-4 my-2">
                      <p className="font-medium text-[var(--text-secondary)]">No matching assumptions</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {searchQuery
                          ? `No assumptions match "${searchQuery}"`
                          : filterBySelectedNode
                            ? `No assumptions linked to ${selectedNode?.name || 'this node'}`
                            : `No assumptions in "${assumptionFilter}" status`}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setAssumptionFilter('all');
                          setSearchQuery('');
                          setFilterBySelectedNode(false);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary-text)] hover:underline font-medium cursor-pointer pt-1"
                      >
                        Reset filters
                      </button>
                    </div>
                  )
                ) : (
                  filteredAssumptions.map((a) => {
                    const isOpen = !a?.status || a.status === 'open' || a.status === 'pending';
                    const isUpdating = updatingId === a.id;
                    const linkedElement = a.linked_element_id
                      ? components.find((c) => c.id === a.linked_element_id) ||
                        (boundaries || []).find((b) => b.id === a.linked_element_id)
                      : null;
                    const isBoundary = Boolean(
                      linkedElement && (boundaries || []).some((b) => b.id === linkedElement.id)
                    );
                    const isLinkedSelected = linkedElement && linkedElement.id === selectedComponentId;

                    return (
                      <div
                        key={a.id}
                        className={`${TS_SURFACES.elevated} p-3 space-y-2 text-xs border border-[var(--border-subtle)] rounded-xl transition-all duration-150`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={TS_TYPOGRAPHY.eyebrow}>Assumption</span>
                            {linkedElement && (
                              <button
                                type="button"
                                onClick={() => onSelectComponent(linkedElement)}
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] text-[10px] font-mono transition-colors cursor-pointer truncate max-w-[150px] ${
                                  isLinkedSelected
                                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] font-semibold ring-1 ring-[var(--accent-primary)]'
                                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)]'
                                }`}
                                title={`Focus ${linkedElement.name} on canvas`}
                              >
                                {isBoundary ? (
                                  <Layers className="size-2.5 shrink-0 text-[var(--accent-primary-text)]" />
                                ) : linkedElement.component_type === 'datastore' ? (
                                  <Database className="size-2.5 shrink-0 text-[var(--sev-medium-text)]" />
                                ) : linkedElement.component_type === 'gateway' ? (
                                  <ShieldCheck className="size-2.5 shrink-0 text-[var(--sev-high-text)]" />
                                ) : linkedElement.component_type === 'external_entity' ? (
                                  <Globe className="size-2.5 shrink-0 text-[var(--sev-critical-text)]" />
                                ) : (
                                  <Server className="size-2.5 shrink-0 text-[var(--accent-primary-text)]" />
                                )}
                                <span className="truncate">{linkedElement.name}</span>
                              </button>
                            )}
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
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

                        {isOpen ? (
                          <div className="space-y-2 pt-1">
                            {expandedRationaleId === a.id ? (
                              <div className="space-y-2 pt-1.5 border-t border-[var(--border-subtle)]">
                                <div className="flex items-center justify-between text-[10.5px]">
                                  <span className="font-medium text-[var(--text-secondary)] flex items-center gap-1">
                                    <FileText className="size-3 text-[var(--accent-primary-text)]" />
                                    Audit Justification (Optional)
                                  </span>
                                  <span
                                    className={`font-mono text-[10px] tabular-nums ${
                                      (rationaleDrafts[a.id]?.length || 0) > 900
                                        ? 'text-[var(--sev-high-text)] font-semibold'
                                        : 'text-[var(--text-muted)]'
                                    }`}
                                  >
                                    {rationaleDrafts[a.id]?.length || 0}/1000
                                  </span>
                                </div>
                                <textarea
                                  value={rationaleDrafts[a.id] ?? ''}
                                  onChange={(e) =>
                                    setRationaleDrafts((prev) => ({ ...prev, [a.id]: e.target.value }))
                                  }
                                  maxLength={1000}
                                  rows={2}
                                  placeholder="e.g. Verified AWS KMS CMK is active for RDS cluster..."
                                  className="w-full text-xs p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] transition-all resize-none"
                                />
                                <div className="flex items-center justify-end gap-1.5 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedRationaleId(null)}
                                    className="px-2 py-1 rounded-[6px] text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleResolveAssumption(a.id, 'confirmed', rationaleDrafts[a.id])
                                    }
                                    disabled={isUpdating || !allowEdit}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[11px] font-semibold text-[var(--status-success)] hover:bg-[var(--status-success)] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    {isUpdating ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                                    <span>Confirm with note</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleResolveAssumption(a.id, 'rejected', rationaleDrafts[a.id])
                                    }
                                    disabled={isUpdating || !allowEdit}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] text-[11px] font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical)] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    {isUpdating ? <Loader2 className="size-3 animate-spin" /> : <X className="size-3" />}
                                    <span>Reject with note</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleResolveAssumption(a.id, 'confirmed')}
                                  disabled={isUpdating || !allowEdit}
                                  title={
                                    !allowEdit
                                      ? !isDraft
                                        ? 'Cannot resolve assumptions on a locked baseline snapshot'
                                        : 'Viewer role cannot resolve assumptions'
                                      : 'Confirm this architecture assumption'
                                  }
                                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-[8px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] py-1 text-xs font-semibold text-[var(--status-success)] hover:bg-[var(--status-success)] hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isUpdating ? (
                                    <Loader2 className="size-3 animate-spin" />
                                  ) : (
                                    <Check className="size-3" />
                                  )}
                                  <span>Confirm</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResolveAssumption(a.id, 'rejected')}
                                  disabled={isUpdating || !allowEdit}
                                  title={
                                    !allowEdit
                                      ? !isDraft
                                        ? 'Cannot resolve assumptions on a locked baseline snapshot'
                                        : 'Viewer role cannot resolve assumptions'
                                      : 'Reject this architecture assumption'
                                  }
                                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-[8px] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] py-1 text-xs font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical)] hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isUpdating ? (
                                    <Loader2 className="size-3 animate-spin" />
                                  ) : (
                                    <X className="size-3" />
                                  )}
                                  <span>Reject</span>
                                </button>
                                {allowEdit && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setExpandedRationaleId(a.id);
                                      setRationaleDrafts((prev) => ({ ...prev, [a.id]: prev[a.id] ?? '' }));
                                    }}
                                    title="Add compliance justification before confirming"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                                  >
                                    <MessageSquarePlus className="size-3 text-[var(--accent-primary-text)]" />
                                    <span>Note</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2 pt-1.5 border-t border-[var(--border-subtle)]">
                            {/* Compliance Justification / Rationale Block */}
                            {expandedRationaleId === a.id ? (
                              <div className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
                                <div className="flex items-center justify-between text-[10.5px]">
                                  <span className="font-medium text-[var(--text-secondary)] flex items-center gap-1">
                                    <FileText className="size-3 text-[var(--accent-primary-text)]" />
                                    Edit Audit Justification
                                  </span>
                                  <span
                                    className={`font-mono text-[10px] tabular-nums ${
                                      (rationaleDrafts[a.id]?.length || 0) > 900
                                        ? 'text-[var(--sev-high-text)] font-semibold'
                                        : 'text-[var(--text-muted)]'
                                    }`}
                                  >
                                    {rationaleDrafts[a.id]?.length || 0}/1000
                                  </span>
                                </div>
                                <textarea
                                  value={rationaleDrafts[a.id] ?? ''}
                                  onChange={(e) =>
                                    setRationaleDrafts((prev) => ({ ...prev, [a.id]: e.target.value }))
                                  }
                                  maxLength={1000}
                                  rows={2}
                                  placeholder="e.g. Verified AWS KMS CMK is active for RDS cluster..."
                                  className="w-full text-xs p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] transition-all resize-none"
                                />
                                <div className="flex items-center justify-end gap-1.5 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedRationaleId(null)}
                                    className="px-2 py-1 rounded-[6px] text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleResolveAssumption(a.id, a.status, rationaleDrafts[a.id])
                                    }
                                    disabled={isUpdating || !allowEdit}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[var(--accent-primary)] text-[11px] font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    {isUpdating ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                                    <span>Save Note</span>
                                  </button>
                                </div>
                              </div>
                            ) : a.rationale ? (
                              <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-2.5 text-[11px] space-y-1">
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
                                    <FileText className="size-2.5 text-[var(--accent-primary-text)]" />
                                    Audit Justification
                                  </span>
                                  {allowEdit && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExpandedRationaleId(a.id);
                                        setRationaleDrafts((prev) => ({ ...prev, [a.id]: a.rationale || '' }));
                                      }}
                                      className="text-[10px] text-[var(--accent-primary-text)] hover:underline font-medium cursor-pointer flex items-center gap-0.5"
                                    >
                                      <Pencil className="size-2.5" />
                                      Edit note
                                    </button>
                                  )}
                                </div>
                                <p className="italic text-[11px] leading-relaxed text-[var(--text-primary)] break-words">
                                  &ldquo;{a.rationale}&rdquo;
                                </p>
                              </div>
                            ) : (
                              allowEdit && (
                                <div className="pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setExpandedRationaleId(a.id);
                                      setRationaleDrafts((prev) => ({ ...prev, [a.id]: '' }));
                                    }}
                                    className="inline-flex items-center gap-1 text-[10.5px] text-[var(--text-muted)] hover:text-[var(--accent-primary-text)] transition-colors cursor-pointer group"
                                  >
                                    <MessageSquarePlus className="size-3 text-[var(--text-muted)] group-hover:text-[var(--accent-primary-text)]" />
                                    <span className="italic underline decoration-dotted underline-offset-2">
                                      Attach audit justification note...
                                    </span>
                                  </button>
                                </div>
                              )
                            )}

                            {/* Audit Attribution & Reopen Footer */}
                            <div className="flex items-center justify-between pt-1 text-[11px]">
                              <div
                                className="flex items-center gap-1 min-w-0 text-[10.5px] text-[var(--text-muted)] truncate"
                                title={a.confirmed_at ? `Verified ${formatDateTime(a.confirmed_at)}` : undefined}
                              >
                                <UserCheck className="size-3 text-[var(--text-muted)] shrink-0" />
                                <span className="truncate">
                                  {a.status === 'confirmed' ? 'Confirmed by' : 'Rejected by'}{' '}
                                  <strong className="font-semibold text-[var(--text-secondary)]">
                                    {formatAuditor(a.confirmed_by, user?.email, user?.id)}
                                  </strong>
                                </span>
                                {a.confirmed_at && (
                                  <>
                                    <span className="text-[var(--text-muted)]">•</span>
                                    <span className="font-mono tabular-nums shrink-0">{timeAgo(a.confirmed_at)}</span>
                                  </>
                                )}
                              </div>
                              {allowEdit && (
                                <button
                                  type="button"
                                  onClick={() => handleResolveAssumption(a.id, 'open')}
                                  disabled={isUpdating}
                                  title={
                                    !isDraft
                                      ? 'Published snapshot is locked against changes'
                                      : 'Reopen assumption for re-evaluation (resets audit status)'
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent hover:border-[var(--border-subtle)] transition-all cursor-pointer disabled:opacity-50 shrink-0 ml-1"
                                >
                                  {isUpdating ? (
                                    <Loader2 className="size-3 animate-spin text-[var(--accent-primary)]" />
                                  ) : (
                                    <RotateCcw className="size-3" />
                                  )}
                                  <span>Reopen</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
