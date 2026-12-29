'use client';

import React, { useState } from 'react';
import { X, ShieldAlert, Calendar, User, Loader2 } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES } from '../constants/theme';

interface RiskAcceptanceModalProps {
  isOpen: boolean;
  threatTitle: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (data: { risk_owner: string; acceptance_expires_at: string; reason: string }) => Promise<void>;
}

function defaultExpiryDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 90);
  return d.toISOString().slice(0, 10);
}

export function RiskAcceptanceModal({
  isOpen,
  threatTitle,
  isSubmitting,
  onClose,
  onConfirm,
}: RiskAcceptanceModalProps) {
  const [riskOwner, setRiskOwner] = useState('');
  const [expiresAt, setExpiresAt] = useState(defaultExpiryDate);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riskOwner.trim()) {
      setError('Risk owner is required');
      return;
    }
    if (!expiresAt) {
      setError('Expiry date is required');
      return;
    }
    setError(null);
    try {
      await onConfirm({
        risk_owner: riskOwner.trim(),
        acceptance_expires_at: expiresAt,
        reason: reason.trim() || `Accepted by ${riskOwner.trim()} until ${expiresAt}`,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to accept risk');
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="risk-accept-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className={`${TS_SURFACES.card} relative w-full max-w-md rounded-2xl border border-[var(--border-subtle)] shadow-xl p-6 space-y-4`}>
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-4 text-[var(--sev-medium-text)]" />
            <h2 id="risk-accept-title" className="text-sm font-bold text-[var(--text-primary)]">Accept Threat Risk</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
            <X className="size-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--text-secondary)] truncate" title={threatTitle}>
          Threat: <span className="font-semibold text-[var(--text-primary)]">{threatTitle}</span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="risk-owner" className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-1">
              <User className="size-3.5" /> Risk Owner
            </label>
            <input
              id="risk-owner"
              type="text"
              value={riskOwner}
              onChange={(e) => setRiskOwner(e.target.value)}
              placeholder="e.g. security-lead@company.com"
              className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
            />
          </div>

          <div>
            <label htmlFor="risk-expiry" className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-1">
              <Calendar className="size-3.5" /> Acceptance Expiry Date
            </label>
            <input
              id="risk-expiry"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
            />
          </div>

          <div>
            <label htmlFor="risk-reason" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Justification (Optional)
            </label>
            <textarea
              id="risk-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Compensating controls or business justification..."
              className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
            />
          </div>

          {error && <p role="alert" className="text-xs text-[var(--sev-critical-text)]">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button type="button" onClick={onClose} disabled={isSubmitting} className={TS_BUTTONS.secondary}>Cancel</button>
            <button type="submit" disabled={isSubmitting} className={TS_BUTTONS.primary}>
              {isSubmitting ? <Loader2 className="size-3.5 animate-spin" /> : 'Confirm Acceptance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
