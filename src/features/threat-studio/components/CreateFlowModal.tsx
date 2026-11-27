'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Unlock,
  Key,
  Layers,
  Loader2,
} from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';

interface CreateFlowModalProps {
  isOpen: boolean;
  sourceName: string;
  targetName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: {
    label?: string;
    protocol: string;
    is_encrypted: boolean;
    requires_auth: boolean;
    data_classification: 'public' | 'internal' | 'pii' | 'financial';
  }) => Promise<void>;
}

const COMMON_PROTOCOLS = [
  'HTTPS',
  'HTTP',
  'gRPC',
  'SQL/TCP',
  'WebSocket',
  'TLS/TCP',
  'DNS/UDP',
  'SSH',
];

export function CreateFlowModal({
  isOpen,
  sourceName,
  targetName,
  isSubmitting,
  onClose,
  onSubmit,
}: CreateFlowModalProps) {
  const [protocol, setProtocol] = useState('HTTPS');
  const [customProtocol, setCustomProtocol] = useState('');
  const [label, setLabel] = useState('');
  const [isEncrypted, setIsEncrypted] = useState(true);
  const [requiresAuth, setRequiresAuth] = useState(true);
  const [dataClassification, setDataClassification] = useState<
    'public' | 'internal' | 'pii' | 'financial'
  >('internal');
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setProtocol('HTTPS');
    setCustomProtocol('');
    setLabel('');
    setIsEncrypted(true);
    setRequiresAuth(true);
    setDataClassification('internal');
    setError(null);

    dialogRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleProtocolChange = (val: string) => {
    setProtocol(val);
    if (val === 'HTTP' || val === 'DNS/UDP') {
      setIsEncrypted(false);
    } else if (val === 'HTTPS' || val === 'gRPC' || val === 'TLS/TCP') {
      setIsEncrypted(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedProtocol = protocol === 'CUSTOM' ? customProtocol.trim() : protocol;
    if (!resolvedProtocol) {
      setError('Please specify a valid network protocol');
      return;
    }

    try {
      await onSubmit({
        protocol: resolvedProtocol,
        label: label.trim() || undefined,
        is_encrypted: isEncrypted,
        requires_auth: requiresAuth,
        data_classification: dataClassification,
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to create data flow');
    }
  };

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
        className={`${TS_SURFACES.card} relative w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] shadow-xl overflow-hidden p-6 space-y-5 animate-in fade-in-50 zoom-in-95`}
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
          <div className="flex-1 truncate">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
              Source
            </span>
            <span className="font-semibold text-[var(--text-primary)] truncate block" title={sourceName}>
              {sourceName}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[var(--accent-primary)] px-2">
            <div className="h-0.5 w-6 bg-[var(--accent-primary)]" />
            <ArrowRight className="size-4 shrink-0" />
          </div>
          <div className="flex-1 truncate text-right">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
              Target
            </span>
            <span className="font-semibold text-[var(--text-primary)] truncate block" title={targetName}>
              {targetName}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Protocol Selection */}
          <div className="space-y-1.5">
            <label htmlFor="flow-protocol" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Protocol
            </label>
            <div className="grid grid-cols-4 gap-2">
              {COMMON_PROTOCOLS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleProtocolChange(p)}
                  className={`rounded-lg py-1.5 px-2 text-xs font-mono font-medium border text-center transition-all cursor-pointer ${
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
          <div className="space-y-1.5">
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
          <div className="grid grid-cols-2 gap-3 pt-1">
            {/* Encryption toggle */}
            <div
              onClick={() => setIsEncrypted(!isEncrypted)}
              className={`rounded-xl border p-3 cursor-pointer transition-colors select-none ${
                isEncrypted
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/30'
                  : 'border-amber-500/40 bg-amber-500/10'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Transit Encryption
                </span>
                {isEncrypted ? (
                  <Lock className="size-3.5 text-[var(--accent-primary)]" />
                ) : (
                  <Unlock className="size-3.5 text-amber-500" />
                )}
              </div>
              <span
                className={`text-[11px] font-medium block ${
                  isEncrypted ? 'text-[var(--status-success)]' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {isEncrypted ? '✓ Encrypted (TLS/mTLS)' : '⚠ Plaintext Flow'}
              </span>
            </div>

            {/* Requires Auth toggle */}
            <div
              onClick={() => setRequiresAuth(!requiresAuth)}
              className={`rounded-xl border p-3 cursor-pointer transition-colors select-none ${
                requiresAuth
                  ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Authentication
                </span>
                <Key className="size-3.5 text-[var(--text-muted)]" />
              </div>
              <span className="text-[11px] font-medium text-[var(--text-secondary)] block">
                {requiresAuth ? 'Requires Auth (JWT/mTLS)' : 'Unauthenticated'}
              </span>
            </div>
          </div>

          {/* Data Classification */}
          <div className="space-y-1.5">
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
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
            >
              <AlertTriangle className="size-4 shrink-0" />
              <span>
                Plaintext data flows crossing trust boundaries trigger STRIDE Information Disclosure &amp; Tampering findings.
              </span>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-500 font-medium">
              {error}
            </p>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className={TS_BUTTONS.secondary}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`${TS_BUTTONS.primary} min-w-[120px]`}
            >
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
