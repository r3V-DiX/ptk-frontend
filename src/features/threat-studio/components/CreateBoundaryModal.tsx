'use client';

import React, { useState } from 'react';
import { X, Shield, Loader2 } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES } from '../constants/theme';

interface CreateBoundaryModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; boundary_type: string }) => Promise<void>;
}

const BOUNDARY_TYPES = [
  { value: 'network_segment', label: 'Network Segment (VPC / DMZ)' },
  { value: 'trust_zone', label: 'Trust Zone (Auth / Internal)' },
  { value: 'container_pod', label: 'Container / Runtime Sandbox' },
  { value: 'third_party', label: 'External / Third-Party Boundary' },
];

export function CreateBoundaryModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: CreateBoundaryModalProps) {
  const [name, setName] = useState('');
  const [boundaryType, setBoundaryType] = useState('network_segment');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Boundary name is required');
      return;
    }
    setError(null);
    try {
      await onSubmit({ name: name.trim(), boundary_type: boundaryType });
      setName('');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create trust boundary');
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="create-boundary-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className={`${TS_SURFACES.card} relative w-full max-w-md rounded-2xl border border-[var(--border-subtle)] shadow-xl p-6 space-y-4`}>
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Shield className="size-4 text-[var(--accent-primary-text)]" />
            <h2 id="create-boundary-title" className="text-sm font-bold text-[var(--text-primary)]">Add Trust Boundary</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="boundary-name" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Boundary Name</label>
            <input
              id="boundary-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Private VPC / Data Tier"
              className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
            />
          </div>

          <div>
            <label htmlFor="boundary-type" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Boundary Type</label>
            <select
              id="boundary-type"
              value={boundaryType}
              onChange={(e) => setBoundaryType(e.target.value)}
              className={`${TS_SURFACES.input} w-full py-1.5 px-3 text-xs`}
            >
              {BOUNDARY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {error && <p role="alert" className="text-xs text-[var(--sev-critical-text)]">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button type="button" onClick={onClose} disabled={isSubmitting} className={TS_BUTTONS.secondary}>Cancel</button>
            <button type="submit" disabled={isSubmitting} className={TS_BUTTONS.primary}>
              {isSubmitting ? <Loader2 className="size-3.5 animate-spin" /> : 'Create Boundary'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
