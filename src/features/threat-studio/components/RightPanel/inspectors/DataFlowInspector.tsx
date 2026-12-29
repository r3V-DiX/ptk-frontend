'use client';

import React from 'react';
import {
  X,
  ArrowRight,
  Lock,
  Unlock,
  Key,
  ShieldAlert,
  Edit3,
  Layers,
} from 'lucide-react';
import { TS_TYPOGRAPHY } from '../../../constants/theme';
import type { CanvasBoundary, CanvasComponent, CanvasDataFlow } from '../../ThreatCanvas';

export interface DataFlowInspectorProps {
  selectedFlow: CanvasDataFlow;
  components: CanvasComponent[];
  boundaries: CanvasBoundary[];
  linkedThreatsCount: number;
  isDraft: boolean;
  onClose: () => void;
  onEditFlow?: (flow: CanvasDataFlow) => void;
}

export function DataFlowInspector({
  selectedFlow,
  components,
  boundaries,
  linkedThreatsCount,
  isDraft,
  onClose,
  onEditFlow,
}: DataFlowInspectorProps) {
  const sourceComp = components.find((c) => c.id === selectedFlow.source_component_id);
  const targetComp = components.find((c) => c.id === selectedFlow.target_component_id);

  const sourceName =
    (typeof sourceComp?.name === 'string' && sourceComp.name) ||
    selectedFlow.source_component_id ||
    'Unknown Source';
  const targetName =
    (typeof targetComp?.name === 'string' && targetComp.name) ||
    selectedFlow.target_component_id ||
    'Unknown Target';

  const sourceBoundary = sourceComp?.trust_boundary_id
    ? boundaries.find((b) => b.id === sourceComp.trust_boundary_id)
    : undefined;
  const targetBoundary = targetComp?.trust_boundary_id
    ? boundaries.find((b) => b.id === targetComp.trust_boundary_id)
    : undefined;

  const flowLabel =
    typeof selectedFlow.label === 'string' && selectedFlow.label.trim().length > 0
      ? selectedFlow.label
      : `${sourceName} → ${targetName}`;

  const protocol =
    typeof selectedFlow.protocol === 'string' && selectedFlow.protocol.trim().length > 0
      ? selectedFlow.protocol
      : 'Unspecified';

  const dataClassification =
    typeof selectedFlow.data_classification === 'string' &&
    selectedFlow.data_classification.trim().length > 0
      ? selectedFlow.data_classification
      : null;

  const isEncrypted = selectedFlow.is_encrypted;
  const requiresAuth =
    typeof selectedFlow.requires_auth === 'boolean' ? selectedFlow.requires_auth : null;
  const crossesBoundary =
    typeof selectedFlow.crosses_trust_boundary === 'boolean'
      ? selectedFlow.crosses_trust_boundary
      : Boolean(sourceBoundary?.id !== targetBoundary?.id && (sourceBoundary || targetBoundary));

  const confidencePct =
    typeof selectedFlow.confidence === 'number'
      ? Math.round(selectedFlow.confidence * 100)
      : null;

  return (
    <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--accent-subtle)]/20 space-y-3 overflow-y-auto">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className={TS_TYPOGRAPHY.eyebrow}>Selected Data Flow</span>
          <h3
            className="text-[13px] font-bold text-[var(--text-primary)] truncate max-w-[260px]"
            title={flowLabel}
          >
            {flowLabel}
          </h3>
          <span className="text-[10px] font-mono text-[var(--accent-primary-text)]">
            {protocol}
            {selectedFlow.provenance ? ` · ${selectedFlow.provenance}` : ''}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close data flow inspector"
          title="Close data flow inspector"
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Source -> Target Route */}
      <div className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1.5">
        <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
          Flow Path
        </span>
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] flex-wrap">
          <span className="truncate max-w-[120px] font-semibold" title={sourceName}>
            {sourceName}
          </span>
          <ArrowRight className="size-3.5 text-[var(--text-muted)] shrink-0" />
          <span className="truncate max-w-[120px] font-semibold" title={targetName}>
            {targetName}
          </span>
        </div>
      </div>

      {/* Security & Classification Properties */}
      <div className="flex items-center gap-1.5 flex-wrap text-[10.5px]">
        {isEncrypted !== undefined && isEncrypted !== null && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold border ${
              isEncrypted
                ? 'bg-[var(--status-success-bg)] text-[var(--status-success)] border-[var(--status-success-border)]'
                : 'bg-[var(--sev-high-subtle)] text-[var(--sev-high)] border-[var(--sev-high-border)]'
            }`}
          >
            {isEncrypted ? <Lock className="size-3" /> : <Unlock className="size-3" />}
            {isEncrypted ? 'Encrypted' : 'Unencrypted'}
          </span>
        )}

        {requiresAuth !== null && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
            <Key className="size-3 text-[var(--accent-primary-text)]" />
            {requiresAuth ? 'Auth Required' : 'No Auth'}
          </span>
        )}

        {dataClassification && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono font-semibold uppercase bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
            {dataClassification}
          </span>
        )}
      </div>

      {/* Trust Boundary Context */}
      {(crossesBoundary || sourceBoundary || targetBoundary) && (
        <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1 text-[11px]">
          <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
            <Layers className="size-3" /> Trust Boundary Context
          </span>
          <div className="text-[11px] text-[var(--text-secondary)]">
            {crossesBoundary ? 'Crosses trust boundary' : 'Within same trust zone'}
            {(sourceBoundary || targetBoundary) && (
              <span className="block text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
                {sourceBoundary?.name || 'Unbounded'} → {targetBoundary?.name || 'Unbounded'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Provenance & Confidence (only when supported by flow metadata) */}
      {(selectedFlow.provenance || confidencePct !== null) && (
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
          <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            Flow Provenance
          </span>
          <span className="font-mono font-semibold text-[var(--text-primary)]">
            {selectedFlow.provenance || 'inferred'}
            {confidencePct !== null ? ` · ${confidencePct}%` : ''}
          </span>
        </div>
      )}

      {/* Linked Threats Count */}
      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
        <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
          <ShieldAlert className="size-3.5 text-[var(--sev-high)]" />
          <span>Linked STRIDE Threats</span>
        </span>
        <span className={`${TS_TYPOGRAPHY.monoMetric} font-bold`}>{linkedThreatsCount}</span>
      </div>

      {/* Edit Flow Action */}
      {isDraft && onEditFlow && (
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => onEditFlow(selectedFlow)}
            className="flex items-center justify-center gap-1.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
          >
            <Edit3 className="size-3.5 text-[var(--accent-primary-text)]" />
            Edit Flow
          </button>
        </div>
      )}
    </div>
  );
}
