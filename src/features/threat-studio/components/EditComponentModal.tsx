'use client';

import React, { useState, useEffect } from 'react';
import { X, Layers, Save, Loader2, AlertTriangle } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import type { CanvasComponent, CanvasBoundary } from './ThreatCanvas';

interface EditComponentModalProps {
  isOpen: boolean;
  component: CanvasComponent | null;
  boundaries: CanvasBoundary[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name?: string;
    component_type?: 'process' | 'datastore' | 'gateway' | 'external_entity';
    boundary_id?: string;
    sensitivity_score?: number;
  }) => Promise<void>;
}

export function EditComponentModal({
  isOpen,
  component,
  boundaries,
  isSubmitting,
  onClose,
  onSubmit,
}: EditComponentModalProps) {
  const [name, setName] = useState('');
  const [componentType, setComponentType] = useState<'process' | 'datastore' | 'gateway' | 'external_entity'>('process');
  const [boundaryId, setBoundaryId] = useState<string>('');
  const [sensitivityScore, setSensitivityScore] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (component) {
      setName(component.name || '');
      setComponentType((component.component_type as any) || 'process');
      setBoundaryId((component.boundary_id as string) || (component.trust_boundary_id as string) || '');
      setSensitivityScore(component.sensitivity_score || 1);
      setError(null);
    }
  }, [component]);

  if (!isOpen || !component) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Component name cannot be empty');
      return;
    }
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        component_type: componentType,
        boundary_id: boundaryId,
        sensitivity_score: sensitivityScore,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update component');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-overlay)] p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className={`${TS_SURFACES.modal} w-full max-w-md p-5 space-y-4`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="size-5 text-[var(--accent-primary-text)]" />
            <h2 className={TS_TYPOGRAPHY.cardHeader}>Edit Component</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] p-3 text-xs text-[var(--sev-critical-text)] flex items-center gap-2"
          >
            <AlertTriangle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Component Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${TS_SURFACES.input} w-full`}
              required
            />
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Component Type</label>
            <select
              value={componentType}
              onChange={(e) => setComponentType(e.target.value as any)}
              className={`${TS_SURFACES.select} w-full`}
            >
              <option value="process">Process (Application Service / Worker)</option>
              <option value="datastore">Datastore (Database / Cache / Bucket)</option>
              <option value="gateway">Gateway (API Gateway / Reverse Proxy)</option>
              <option value="external_entity">External Entity (Third-Party / Client)</option>
            </select>
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>Trust Boundary</label>
            <select
              value={boundaryId}
              onChange={(e) => setBoundaryId(e.target.value)}
              className={`${TS_SURFACES.select} w-full`}
            >
              <option value="">(No Boundary / Unbounded)</option>
              {boundaries.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`${TS_TYPOGRAPHY.eyebrow} mb-1 block`}>
              Asset Sensitivity Tier: <span className={TS_TYPOGRAPHY.monoMetric}>{sensitivityScore} / 5</span>
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={sensitivityScore}
              onChange={(e) => setSensitivityScore(Number(e.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              {sensitivityScore >= 4 ? '💎 High sensitivity: Auto-promotes to Crown Jewel target for attack path analysis.' : 'Standard operational asset.'}
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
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
              className={TS_BUTTONS.primary}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
