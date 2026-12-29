'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, ArrowRight, ShieldCheck, AlertTriangle, Lock, Unlock, Key, Loader2 } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES } from '../constants/theme';

interface CreateFlowModalProps {
  isOpen: boolean;
  sourceName: string;
  targetName?: string;
  sourceId?: string;
  targetId?: string;
  availableTargets?: Array<{ id: string; name: string }>;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: {
    target_component_id?: string;
    label?: string;
    protocol: string;
    is_encrypted: boolean;
    requires_auth: boolean;
    data_classification: 'public' | 'internal' | 'pii' | 'financial';
  }) => Promise<void>;
}

const COMMON_PROTOCOLS = ['HTTPS', 'HTTP', 'gRPC', 'SQL/TCP', 'WebSocket', 'TLS/TCP', 'DNS/UDP', 'SSH'];

export function CreateFlowModal({
  isOpen,
  sourceName,
  targetName = '',
  sourceId,
  targetId,
  availableTargets = [],
  isSubmitting,
  onClose,
  onSubmit,
}: CreateFlowModalProps) {
  const [protocol, setProtocol] = useState('HTTPS');
  const [label, setLabel] = useState('');
  const [isEncrypted, setIsEncrypted] = useState(true);
  const [requiresAuth, setRequiresAuth] = useState(true);
  const [dataClassification, setDataClassification] = useState<'public' | 'internal' | 'pii' | 'financial'>('internal');
  const [chosenTargetId, setChosenTargetId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setProtocol('HTTPS');
    setLabel('');
    setIsEncrypted(true);
    setRequiresAuth(true);
    setDataClassification('internal');
    setChosenTargetId(targetId || (availableTargets[0]?.id ?? ''));
    setError(null);
    dialogRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, targetId, availableTargets, onClose]);

  if (!isOpen) return null;

  const handleProtocolChange = (val: string) => {
    setProtocol(val);
    if (val === 'HTTP' || val === 'DNS/UDP') {
      setIsEncrypted(false);
    } else if (['HTTPS', 'gRPC', 'TLS/TCP'].includes(val)) {
      setIsEncrypted(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTargetId = targetId || chosenTargetId;
    if (!finalTargetId) {
      setError('Please select a target component to connect');
      return;
    }
    if (sourceId && finalTargetId === sourceId) {
      setError('Source and target component cannot be the same');
      return;
    }
    setError(null);
    try {
      await onSubmit({
        target_component_id: finalTargetId,
        protocol,
        label: label.trim() || undefined,
        is_encrypted: isEncrypted,
        requires_auth: requiresAuth,
        data_classification: dataClassification,
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to create data flow');
    }
  };

  const hasNoTargets = !targetId && availableTargets.length === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-flow-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`${TS_SURFACES.card} relative w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] shadow-xl overflow-hidden p-6 space-y-4 animate-in fade-in-50 zoom-in-95`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]">
              <ShieldCheck className="size-4" />
            </div>
            <h2 id="create-flow-title" className="text-sm font-bold text-[var(--text-primary)]">
              Connect Architecture Data Flow
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Source ➔ Target Visual Indicator */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
          <div className="flex-1 min-w-0">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Source</span>
            <span className="font-semibold text-[var(--text-primary)] truncate block" title={sourceName}>
              {sourceName}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[var(--accent-primary)] px-2 shrink-0">
            <div className="h-0.5 w-5 bg-[var(--accent-primary)]" />
            <ArrowRight className="size-4 shrink-0" />
          </div>
          <div className="flex-1 min-w-0 text-right">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Target</span>
            {targetId || !availableTargets.length ? (
              <span className="font-semibold text-[var(--text-primary)] truncate block" title={targetName}>
                {targetName || 'Target Component'}
              </span>
            ) : (
              <select
                value={chosenTargetId}
                onChange={(e) => setChosenTargetId(e.target.value)}
                className="mt-0.5 w-full text-xs bg-[var(--bg-card)] border border-[var(--border-strong)] rounded px-1.5 py-0.5 text-[var(--text-primary)] font-medium text-right cursor-pointer"
                aria-label="Target Component"
              >
                {availableTargets.map((t) => (
                  <option key={t.id} value={t.id} className="text-left">
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {hasNoTargets && (
          <div className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)] text-center">
            No other components found. Add another component to the architecture first.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Protocol Selection */}
          <div className="space-y-1">
            <label htmlFor="flow-protocol" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Protocol
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {COMMON_PROTOCOLS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleProtocolChange(p)}
                  className={`rounded-lg py-1 px-2 text-xs font-mono font-medium border text-center transition-all cursor-pointer ${
                    protocol === p
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] font-bold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Flow Label */}
          <div className="space-y-1">
            <label htmlFor="flow-label" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Flow Label (Optional)
            </label>
            <input
              id="flow-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. REST API, User Auth, DB Connection Pool"
              className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
            />
          </div>

          {/* Encryption & Auth Toggles */}
          <div className="grid grid-cols-2 gap-2.5 pt-0.5">
            <div
              onClick={() => setIsEncrypted(!isEncrypted)}
              className={`rounded-xl border p-2.5 cursor-pointer transition-colors select-none ${
                isEncrypted ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/30' : 'border-amber-500/40 bg-amber-500/10'
              }`}
            >
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-xs font-semibold text-[var(--text-primary)]">Transit Encryption</span>
                {isEncrypted ? <Lock className="size-3.5 text-[var(--accent-primary)]" /> : <Unlock className="size-3.5 text-amber-500" />}
              </div>
              <span className={`text-[11px] font-medium block ${isEncrypted ? 'text-[var(--status-success)]' : 'text-amber-600 dark:text-amber-400'}`}>
                {isEncrypted ? '✓ Encrypted (TLS/mTLS)' : '⚠ Plaintext Flow'}
              </span>
            </div>

            <div
              onClick={() => setRequiresAuth(!requiresAuth)}
              className={`rounded-xl border p-2.5 cursor-pointer transition-colors select-none ${
                requiresAuth ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]' : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
              }`}
            >
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-xs font-semibold text-[var(--text-primary)]">Authentication</span>
                <Key className="size-3.5 text-[var(--text-muted)]" />
              </div>
              <span className="text-[11px] font-medium text-[var(--text-secondary)] block">
                {requiresAuth ? 'Requires Auth' : 'Unauthenticated'}
              </span>
            </div>
          </div>

          {/* Data Classification */}
          <div className="space-y-1">
            <label htmlFor="flow-data-class" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Data Classification
            </label>
            <select
              id="flow-data-class"
              value={dataClassification}
              onChange={(e) => setDataClassification(e.target.value as any)}
              className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
            >
              <option value="internal">Internal / Operational Telemetry</option>
              <option value="public">Public Metadata &amp; Static Assets</option>
              <option value="pii">PII (Personally Identifiable Information)</option>
              <option value="financial">Financial Data &amp; Secrets / Keys</option>
            </select>
          </div>

          {!isEncrypted && (
            <div role="alert" className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="size-4 shrink-0" />
              <span>Plaintext data flows crossing trust boundaries trigger STRIDE Information Disclosure &amp; Tampering findings.</span>
            </div>
          )}

          {error && <p role="alert" className="text-xs text-red-500 font-medium">{error}</p>}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button type="button" onClick={onClose} disabled={isSubmitting} className={TS_BUTTONS.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting || hasNoTargets} className={`${TS_BUTTONS.primary} min-w-[120px]`}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Connecting...
                </>
              ) : (
                'Create Data Flow'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
