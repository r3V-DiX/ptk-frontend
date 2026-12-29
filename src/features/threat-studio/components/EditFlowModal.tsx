'use client';

import React, { useEffect, useState } from 'react';
import { X, ArrowRight, Lock, Unlock, Key, Loader2, Trash2 } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES } from '../constants/theme';
import type { CanvasDataFlow } from './ThreatCanvas';

interface EditFlowModalProps {
  isOpen: boolean;
  flow: CanvasDataFlow | null;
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
  onDelete?: (flowId: string) => Promise<void> | void;
}

const COMMON_PROTOCOLS = ['HTTPS', 'HTTP', 'gRPC', 'SQL/TCP', 'WebSocket', 'TLS/TCP', 'DNS/UDP', 'SSH'];

export function EditFlowModal({
  isOpen,
  flow,
  sourceName,
  targetName,
  isSubmitting,
  onClose,
  onSubmit,
  onDelete,
}: EditFlowModalProps) {
  const [protocol, setProtocol] = useState('HTTPS');
  const [label, setLabel] = useState('');
  const [isEncrypted, setIsEncrypted] = useState(true);
  const [requiresAuth, setRequiresAuth] = useState(true);
  const [dataClassification, setDataClassification] = useState<'public' | 'internal' | 'pii' | 'financial'>('internal');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (flow) {
      setProtocol(flow.protocol || 'HTTPS');
      setLabel(typeof flow.label === 'string' ? flow.label : '');
      setIsEncrypted(Boolean(flow.is_encrypted ?? true));
      setRequiresAuth(Boolean(flow.requires_auth ?? true));
      setDataClassification((flow.data_classification as any) || 'internal');
      setError(null);
    }
  }, [flow]);

  if (!isOpen || !flow) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await onSubmit({
        protocol,
        label: label.trim() || undefined,
        is_encrypted: isEncrypted,
        requires_auth: requiresAuth,
        data_classification: dataClassification,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update data flow');
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="edit-flow-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className={`${TS_SURFACES.card} relative w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] shadow-xl p-6 space-y-4`}>
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h2 id="edit-flow-title" className="text-sm font-bold text-[var(--text-primary)]">Edit Data Flow</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
            <X className="size-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
          <span className="font-semibold text-[var(--text-primary)] truncate">{sourceName}</span>
          <ArrowRight className="size-4 text-[var(--accent-primary)] shrink-0" />
          <span className="font-semibold text-[var(--text-primary)] truncate">{targetName}</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-4 gap-1.5">
            {COMMON_PROTOCOLS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProtocol(p)}
                className={`rounded-lg py-1 px-2 text-xs font-mono border text-center cursor-pointer ${
                  protocol === p
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] font-bold'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Flow label (optional)"
            className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setIsEncrypted(!isEncrypted)}
              className={`rounded-xl border p-2.5 text-left cursor-pointer ${
                isEncrypted ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/30' : 'border-[var(--sev-medium-border)] bg-[var(--sev-medium-bg)]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
                <span>Encryption</span>
                {isEncrypted ? <Lock className="size-3.5 text-[var(--accent-primary)]" /> : <Unlock className="size-3.5 text-[var(--sev-medium-text)]" />}
              </div>
              <span className="text-[11px] text-[var(--text-secondary)]">{isEncrypted ? 'Encrypted (TLS)' : 'Plaintext'}</span>
            </button>

            <button
              type="button"
              onClick={() => setRequiresAuth(!requiresAuth)}
              className={`rounded-xl border p-2.5 text-left cursor-pointer ${
                requiresAuth ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]' : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
                <span>Auth</span>
                <Key className="size-3.5 text-[var(--text-muted)]" />
              </div>
              <span className="text-[11px] text-[var(--text-secondary)]">{requiresAuth ? 'Requires Auth' : 'Unauthenticated'}</span>
            </button>
          </div>

          <select
            value={dataClassification}
            onChange={(e) => setDataClassification(e.target.value as any)}
            className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
          >
            <option value="internal">Internal</option>
            <option value="public">Public</option>
            <option value="pii">PII</option>
            <option value="financial">Financial / Secrets</option>
          </select>

          {error && <p role="alert" className="text-xs text-[var(--sev-critical-text)]">{error}</p>}

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
            {onDelete ? (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(flow.id);
                  onClose();
                }}
                disabled={isSubmitting}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Delete Flow
              </button>
            ) : <div />}
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} disabled={isSubmitting} className={TS_BUTTONS.secondary}>Cancel</button>
              <button type="submit" disabled={isSubmitting} className={TS_BUTTONS.primary}>
                {isSubmitting ? <Loader2 className="size-3.5 animate-spin" /> : 'Save Flow'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
